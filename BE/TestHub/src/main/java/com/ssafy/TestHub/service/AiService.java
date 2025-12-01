package com.ssafy.TestHub.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.TestHub.Enum.AiSeverity;
import com.ssafy.TestHub.ai.ReportSeverityPrompt;
import com.ssafy.TestHub.domain.Error;
import com.ssafy.TestHub.domain.Report;
import com.ssafy.TestHub.dto.ai.*;
import com.ssafy.TestHub.dto.report.ErrorBundleDto;
import com.ssafy.TestHub.repository.*;
import com.ssafy.TestHub.util.JsonUtil;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.reactive.function.client.WebClient;
import com.ssafy.TestHub.domain.*;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;


@Service
@Slf4j
@RequiredArgsConstructor
public class AiService {

    @Value("${gms.api.api-key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ReportRepository reportRepository;
    private final ObjectMapper objectMapper;
    private final ErrorRepository errorRepository;
    private final AnnouncementRepositoy announcementRepository;
    private final AnnouncementAISummaryRepository aiSummaryRepository;
    private final ReportAiSummaryRepository reportAiSummaryRepository;
    @Value("${app.base-url}")
    private String baseUrl;

    @Transactional(propagation = REQUIRES_NEW)
    @Async("aiTaskExecutor")
    public void reportAllAiCreate(boolean shouldCreateAll, Long announcementId) {
        if (!shouldCreateAll) {
            log.info("[reportAllAiCreate] shouldCreateAll=false, skip. announcementId={}", announcementId);
            return;
        }
        try {
            reportAllSummary(announcementId);
        } catch (Exception e) {
            log.error("전체 리포트 AI 요약 생성 중 에러 발생: {}", e.getMessage(), e);
        }
    }

    @Transactional(propagation = REQUIRES_NEW)
    @Async("aiTaskExecutor")
    public void reportAiCreate(boolean shouldCreate, List<Long> errorIds, Long reportId) {
        if (!shouldCreate) {
            log.info("[reportAiCreate] shouldCreate=false, skip. reportId={}", reportId);
            return;
        }

        try {
            // 새 트랜잭션 context에서 다시 조회 (Report / Error)
            Report report = reportRepository.findById(reportId)
                    .orElseThrow(() -> new NoSuchElementException("AI 요약 생성용 Report를 찾을 수 없습니다. id=" + reportId));

            if (errorIds == null || errorIds.isEmpty()) {
                log.warn("[reportAiCreate] errorIdsForAi is empty. reportId={}", reportId);
                return;
            }

            List<Error> errorList = errorRepository.findAllById(errorIds);
            log.info("[reportAiCreate] fetched errors for AI. reportId={}, size={}", reportId, errorList.size());

            // 정렬 기준: createAt → errorId
            errorList.sort(
                    Comparator.comparing(Error::getCreateAt,
                                    Comparator.nullsLast(Comparator.naturalOrder()))
                            .thenComparing(Error::getErrorId,
                                    Comparator.nullsLast(Long::compareTo))
            );

            List<ErrorBundleDto> bundles = errorList.stream()
                    .map(e -> new ErrorBundleDto(e.getErrorId(), e.getComment()))
                    .toList();

            log.info("[aiSummaryCreate] reportId={}, bundleSize={}", report.getReportId(), bundles.size());
            analyzeSeverity(bundles, report);
        } catch (Exception e) {
            log.error("개별 리포트 AI 요약 생성 중 에러 발생: {}", e.getMessage(), e);
        }
    }

    public void analyzeSeverity(List<ErrorBundleDto> bundles, Report report) {
        // 1) 프롬프트 생성
        String prompt = ReportSeverityPrompt.reportBuild(bundles);

        // 2) 요청 바디 구성
        Map<String, Object> body = new HashMap<>();
        body.put("model", "gpt-4o-mini");
        body.put("temperature", 0); // 일관성 강화를 위해 권장
        body.put("messages", List.of(
                Map.of("role", "system", "content",
                        """
                        역할: 당신은 QA 리포트 편집자이며 테스트 리포트의 이슈를 중요도별로 분류하는 전문가입니다.
                        출력은 반드시 유효한 JSON 객체 하나만. 코드블록/설명/접두·접미 텍스트 금지.
                        """),
                Map.of("role", "user", "content", prompt)
        ));

        String response = ChatGptWebClient(body);
        // 5) content만 추출 → JSON만 안전하게 파싱
        try {
            ObjectNode out = CheckReportSummaryJson(response);
            log.info("report AI 요약 : {}",out.toString());
            ReportAiSummarySave(report, out.toString());
        } catch (Exception e) {
            throw new RuntimeException("❌ GMS 응답 파싱 실패: " + response, e);
        }
    }

    // Old reportAlSummary  (공고에 대한 리포트 전체 조회)
//    public void reportAllSummary(Long announcementId) {
//        try {
//            // 1) MediaItem 목록 구성 (이미 구현되어 있는 메서드라고 가정)
//            List<MediaItem> items = reportMediaItemCreate(announcementId);
//            if (items.isEmpty()) return;
//
//            // 2) 텍스트 기반 규칙 + ITEMS 설명 프롬프트
//            String prompt = ReportSeverityPrompt.reportAllBuild(items ,true);
//
//            // 3) system 메시지
//            Map<String, Object> systemMessage = Map.of(
//                    "role", "system",
//                    "content", """
//                    당신은 QA 리포트 편집자이며 테스트 리포트의 중복 항목을 군집화하는 전문가입니다.
//                    오직 JSON 객체만 출력하세요. 설명, 코드블록, 주석, 추가 텍스트는 절대 포함하지 마세요.
//
//                    출력 스키마:
//                    {
//                      "0": {
//                        "title": "<6~12자 한국어>",
//                        "items": [
//                          { "nickName": "<문자열>", "index": <정수>, "errorId": <정수> },
//                          { "nickName": "<문자열>", "index": <정수>, "errorId": <정수> }
//                        ]
//                      },
//                      "1": { "title": "<6~12자 한국어>", "items": [ ... ] }
//                    }
//
//                    규칙:
//                    - 키는 반드시 "0","1","2",... (문자열 숫자).
//                    - title은 6~12자 한국어, 명사 위주.
//                    - JSON 외의 모든 텍스트(설명/코드블록/앞뒤 문장) 금지.
//                    """
//            );
//
//            // 4) user 메시지 content 배열 구성 (멀티모달)
//            List<Map<String, Object>> userContent = new ArrayList<>();
//
//            // 4-1) 첫 번째 파트: 텍스트 프롬프트 전체
//            userContent.add(Map.of(
//                    "type", "text",
//                    "text", prompt
//            ));
//
//            // 4-2) 이미지 파트들: imageRef = 0부터 items 순서대로
//            for (MediaItem item : items) {
//                String imageUrl = item.imageUrl();
//                if (imageUrl == null || imageUrl.isBlank()) {
//                    // 이미지가 없으면 스킵 (image_sim=0으로 간주하라고 프롬프트에 이미 명시)
//                    continue;
//                }
//
//                Map<String, Object> imagePart = new HashMap<>();
//                imagePart.put("type", "image_url");
//                imagePart.put("image_url", Map.of("url", imageUrl));
//
//                userContent.add(imagePart);
//            }
//
//            Map<String, Object> userMessage = Map.of(
//                    "role", "user",
//                    "content", userContent
//            );
//
//            // 5) 최종 body (GMS → OpenAI chat/completions)
//            Map<String, Object> body = new HashMap<>();
//            //body.put("model", "gpt-4o-mini");              // Vision 지원 확인됨
//            body.put("model", "gpt-4o");              // Vision 지원 확인됨
//            body.put("temperature", 0);
//            body.put("response_format", Map.of("type", "json_object"));
//            body.put("messages", List.of(systemMessage, userMessage));
//
//            // 6) 호출 + JSON 파싱
//            String contentJson = checkReportAllJson(body); // 내부에서 ChatGptWebClient 호출
//            log.info("cluster result={}", contentJson);
//
//            // 7) 도메인 객체로 파싱 후 저장 (기존 로직 활용)
//            List<AnnouncementAiCluster> clusterList = JsonUtil.parseClusters(contentJson);
//            AnnouncementAiSummarySave(announcementId, clusterList, items);
//
//        } catch (JsonProcessingException e) {
//            log.error("JSON 파싱 에러 {}", e.getMessage());
//            throw new RuntimeException("JSON 파싱 에러", e);
//        }
//    }

    public void reportAllSummary(Long announcementId) {
        try {
            // 1) MediaItem 목록 구성
            List<MediaItem> items = reportMediaItemCreate(announcementId);
            if (items.isEmpty()) return;

            // 2) system 메시지는 공통
            Map<String, Object> systemMessage = Map.of(
                    "role", "system",
                    "content", """
                당신은 QA 리포트 편집자이며 테스트 리포트의 중복 항목을 군집화하는 전문가입니다.
                오직 JSON 객체만 출력하세요. 설명, 코드블록, 주석, 추가 텍스트는 절대 포함하지 마세요.

                출력 스키마:
                {
                  "0": {
                    "title": "<6~12자 한국어>",
                    "items": [
                      { "nickName": "<문자열>", "index": <정수>, "errorId": <정수> },
                      { "nickName": "<문자열>", "index": <정수>, "errorId": <정수> }
                    ]
                  },
                  "1": { "title": "<6~12자 한국어>", "items": [ ... ] }
                }

                규칙:
                - 키는 반드시 "0","1","2",... (문자열 숫자).
                - title은 6~12자 한국어, 명사 위주.
                - JSON 외의 모든 텍스트(설명/코드블록/앞뒤 문장) 금지.
                """
            );

            String contentJson;

            try {
                // ===== 1차 시도: 텍스트 + 이미지 =====
                String prompt = ReportSeverityPrompt.reportAllBuild(items, true);

                // user content (텍스트 + image_url 파트)
                List<Map<String, Object>> userContent = new ArrayList<>();
                userContent.add(Map.of(
                        "type", "text",
                        "text", prompt
                ));

                // image_url 파트 추가
                for (MediaItem item : items) {
                    String imageUrl = item.imageUrl();
                    if (imageUrl == null || imageUrl.isBlank()) {
                        continue;
                    }

                    Map<String, Object> imagePart = new HashMap<>();
                    imagePart.put("type", "image_url");
                    imagePart.put("image_url", Map.of("url", imageUrl));

                    userContent.add(imagePart);
                }

                Map<String, Object> userMessage = Map.of(
                        "role", "user",
                        "content", userContent
                );

                Map<String, Object> body = new HashMap<>();
                body.put("model", "gpt-4o"); // Vision 지원
                body.put("temperature", 0);
                body.put("response_format", Map.of("type", "json_object"));
                body.put("messages", List.of(systemMessage, userMessage));

                // 실제 호출 + JSON 파싱
                contentJson = checkReportAllJson(body);
            } catch (Exception ex) {
                // ===== 2차 시도: 텍스트-only =====
                log.warn("[reportAllSummary] 이미지 포함 요청 실패, 텍스트-only로 재시도. announcementId={}, cause={}",
                        announcementId, ex.getMessage());

                String prompt = ReportSeverityPrompt.reportAllBuild(items, false);

                List<Map<String, Object>> userContent = new ArrayList<>();
                userContent.add(Map.of(
                        "type", "text",
                        "text", prompt
                ));
                // ❗ 텍스트-only 모드이므로 image_url 파트는 추가하지 않음

                Map<String, Object> userMessage = Map.of(
                        "role", "user",
                        "content", userContent
                );

                Map<String, Object> body = new HashMap<>();
                body.put("model", "gpt-4o");
                body.put("temperature", 0);
                body.put("response_format", Map.of("type", "json_object"));
                body.put("messages", List.of(systemMessage, userMessage));

                contentJson = checkReportAllJson(body);
            }

            log.info("cluster result={}", contentJson);

            // 3) 도메인 객체로 파싱 후 저장
            List<AnnouncementAiCluster> clusterList = JsonUtil.parseClusters(contentJson);
            AnnouncementAiSummarySave(announcementId, clusterList, items);
        } catch (JsonProcessingException e) {
            log.error("JSON 파싱 에러 {}", e.getMessage());
            throw new RuntimeException("JSON 파싱 에러", e);
        }
    }

    /*
        GMS로 받은 리포트 AI summary 파싱 및 데이터 저장
        테이블 : ReportAiSummary
     */
    @Transactional
    public void ReportAiSummarySave(Report report, String json) {
        // 1) JSON 파싱
        ReportAiSummaryParsingDto payload;
        try {
            payload = objectMapper.readValue(json, ReportAiSummaryParsingDto.class);
        } catch (Exception e) {
            throw new IllegalArgumentException("AI 요약 JSON 파싱 실패", e);
        }

        // 4) 변환: Map<String, Item> → List<ReportAiSummary>
        List<ReportAiSummary> toSave = payload.getByIndex().entrySet().stream()
                .map(entry -> {
                    String key = entry.getKey();
                    ReportAiSummaryParsingDto.AiSummaryItem item = entry.getValue();
                    if (item == null || item.getSummary() == null || item.getSummary().isBlank()) {
                        return null; // 요약 없는 건 스킵
                    }

                    int orderIndex;
                    try {
                        orderIndex = Integer.parseInt(key);
                    } catch (NumberFormatException nfe) {
                        // 키가 정수가 아니면 스킵
                        return null;
                    }

                    // 1) 엔티티 생성 (report는 아직 세팅하지 않음)
                    ReportAiSummary ras = ReportAiSummary.builder()
                            .orderIndex(orderIndex)
                            .errorId(item.getErrorId())
                            .summary(item.getSummary().trim())
                            .severity(AiSeverity.from(item.getSeverity()))
                            .build();

                    // 2) 편의 메서드로 양방향 관계 설정
                    ras.addReport(report);
                    return ras;
                })
                .filter(Objects::nonNull)
                // 정렬(유니크 제약 및 UI 일관성 확보)
                .sorted(Comparator.comparingInt(ReportAiSummary::getOrderIndex))
                .toList();

        if (toSave.isEmpty()) {
            // 남길 게 없으면 그냥 종료 (기존은 이미 삭제됨)
            return;
        }

        // 5) 저장 (부모-자식 구조 아니므로 일괄 save)
        reportAiSummaryRepository.saveAll(toSave);
    }

    /*
        GMS로 받은 공고 AI summary 파싱 및 데이터 저장
        테이블 : AnnouncementAISummary
     */
    @Transactional
    public void AnnouncementAiSummarySave(Long announcementId,
                                          List<AnnouncementAiCluster> aiclusterList,
                                          List<MediaItem> mediaItems) {

        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new NoSuchElementException("존재하지 않는 공고입니다. id=" + announcementId));

        // 굳이 announcement.add... 로 부모의 LAZY 컬렉션을 건드리지 않습니다.
        List<AnnouncementAISummary> parents = new ArrayList<>();

        var clusters = new ArrayList<>(aiclusterList);
        clusters.sort(Comparator.comparingInt(AnnouncementAiCluster::orderIndex));

        for (var cluster : clusters) {
            if (cluster.title() == null || cluster.title().isBlank()) continue;
            if (cluster.items() == null || cluster.items().isEmpty()) continue;

            AnnouncementAISummary parent = AnnouncementAISummary.builder()
                    .orderIndex(cluster.orderIndex())
                    .title(cluster.title())
                    .announcement(announcement) // ❗ 소유측(자식)만 세팅
                    .build();

            int localOrder = 0;
            for (var e : cluster.items()) {
                if (e == null || e.errorId() == null || e.idx() < 0) continue;

                AnnouncementAISummaryItem child = AnnouncementAISummaryItem.builder()
                        .summary(parent)
                        .errorId(e.errorId())
                        .nickName(e.nickName())
                        .indexInReport(e.idx())
                        .orderIndex(localOrder++)
                        .build();

                parent.addItem(child); // parent의 items는 보통 EAGER가 아님 → 하지만 same session이므로 OK
            }

            if (!parent.getItems().isEmpty()) {
                parents.add(parent);
            }
        }

        // cascade 사용여부에 따라 선택
        // ① 자식 리포지토리 직접 저장(현재 코드와 동일)
        aiSummaryRepository.saveAll(parents);

        // ② 또는 부모 컬렉션을 터치하지 않는 대신 cascade=PERSIST/MERGE 걸고 announcement만 save
        // announcementRepository.save(announcement);

        announcement.setReportAiSummaryCompleteDate(LocalDateTime.now());
        announcementRepository.save(announcement);
    }

    public List<MediaItem> reportMediaItemCreate(Long announcementId) {
        // 1) 리포트 목록
        List<Long> reportIds = reportRepository.findAllReportIdsByAnnouncementId(announcementId);
        List<Report> reports = reportRepository.findReportsWithErrorsByIds(reportIds);
        // ↑ 여기서는 errors만 fetch-join (media는 나중에 배치/서브셀렉트 권장)

        // 2) 리포트에 속한 모든 에러를 한 번에 가져오되, 나중에 "리포트별"로 그룹핑
        List<Long> allErrorIds = reports.stream()
                .flatMap(r -> r.getErrors().stream())
                .map(Error::getErrorId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        // media까지 붙여서 로딩 (한 번에)
        List<Error> loadedErrors = errorRepository.fetchMediaByErrorIds(allErrorIds);

        // 3) 리포트별로 에러 묶기 (reportId → List<Error>)
        Map<Long, List<Error>> errorsByReport = loadedErrors.stream()
                .filter(e -> e.getReport() != null && e.getReport().getReportId() != null)
                .collect(Collectors.groupingBy(e -> e.getReport().getReportId()));

        // 4) 정렬 기준(생성일 → id). aiSummary 생성 시점과 반드시 동일해야 함!
        Comparator<Error> errorOrder = Comparator
                .comparing(Error::getCreateAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(Error::getErrorId, Comparator.nullsLast(Comparator.naturalOrder()));

        List<MediaItem> items = new ArrayList<>();

        // 5) 각 리포트별로만 인덱스 매칭
        for (Report report : reports) {
            // 이 리포트의 에러만
            List<Error> local = new ArrayList<>(
                    errorsByReport.getOrDefault(report.getReportId(), List.of())
            );
            local.sort(errorOrder); // 인덱스 기준 맞추기
            log.info(local.toString());

            for (int i = 0; i < local.size(); i++) {
                Error e = local.get(i);
                String text = e.getComment();
                log.info("{}번쨰 text : {} ",i,text);
                // 첫 번째 이미지 URL (다형성)
                String imageUrl = null;
                for (var m : e.getMedia()) {
                    if (m instanceof Image img) {
                        String prefix = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
                        imageUrl = prefix + "images/" + img.getFileUrl();
                        break;
                    }
                }

                MediaKey key = new MediaKey(e.getErrorId() , report.getUser().getNickname() , i);
                items.add(new MediaItem(key, text, imageUrl));
            }
        }
        return items;
    }


    /*
        ChatGptWebclient Api default 기능
     */
    private String ChatGptWebClient(Map<String, Object> body ) {
        WebClient client = WebClient.builder()
                .baseUrl("https://gms.ssafy.io/gmsapi/api.openai.com")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .build();

        try {
            // 🔍 실제로 나가는 JSON 바디 확인용
            String jsonBody = objectMapper.writeValueAsString(body);
            log.info("[GMS REQUEST] {}", jsonBody);

            return client.post()
                    .uri("/v1/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(jsonBody)  // 문자열로 보내도 되고, bodyValue(body) 그대로 써도 됨
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();
        } catch (Exception e) {
            log.error("[GMS ERROR] {}", e.getMessage(), e);
            throw new IllegalStateException(e);
        }
    }


    private String checkReportAllJson(Map<String, Object> body) throws JsonProcessingException {
        String response = ChatGptWebClient(body); // OpenAI 호환 래퍼 응답(JSON 문자열)

        ObjectMapper mapper = new ObjectMapper();
        JsonNode root = mapper.readTree(response);

        // 모델 content 노드 추출
        JsonNode contentNode = root.path("choices").path(0).path("message").path("content");

        String contentJson;
        if (contentNode.isTextual()) {
            // 일부 런타임은 content를 문자열로 내려줌
            contentJson = contentNode.asText();
        } else if (contentNode.isObject() || contentNode.isArray()) {
            // response_format=json_object 모드에서 객체 그대로 내려오는 경우
            contentJson = contentNode.toString();
        } else {
            throw new IllegalStateException("모델 content가 비어있거나 예상치 못한 타입입니다.");
        }

        // 최소한의 스키마 검증(타입/필드 존재 여부)
        JsonNode test = mapper.readTree(contentJson);
        if (!test.isObject()) {
            throw new IllegalStateException("최종 content는 JSON 객체여야 합니다.");
        }
        return contentJson;
    }

    private static ObjectNode CheckReportSummaryJson(String response) throws JsonProcessingException {
        ObjectMapper mapper = new ObjectMapper();

        // 1️⃣ GMS 전체 응답(JSON)에서 message.content 추출
        JsonNode root = mapper.readTree(response);
        String content = root.path("choices").path(0).path("message").path("content").asText();

        // 2️⃣ 코드펜스 / 잡텍스트 섞였을 대비: 첫 '{' ~ 마지막 '}' 만 취함
        String jsonOnly = content == null ? "" : content.trim();
        int s = jsonOnly.indexOf('{');
        int e = jsonOnly.lastIndexOf('}');
        if (s < 0 || e <= s) {
            throw new IllegalStateException("응답 JSON 형식 오류: JSON 블록을 찾을 수 없습니다.");
        }
        jsonOnly = jsonOnly.substring(s, e + 1);

        // 3️⃣ 실제 페이로드 파싱
        JsonNode payload = mapper.readTree(jsonOnly);

        // 4️⃣ 새 스키마: 반드시 "byIndex" 객체여야 함
        JsonNode byIndex = payload.get("byIndex");
        if (byIndex == null || !byIndex.isObject()) {
            throw new IllegalStateException("응답 JSON 형식 오류: 'byIndex' 객체가 없습니다.");
        }

        // 5️⃣ 엔트리 검증 + severity 정규화 + errorId 유효성 검사
        Set<String> allowed = Set.of("critical", "high", "medium", "low", "lowest");
        ObjectNode normalized = mapper.createObjectNode();

        List<Integer> indexList = new ArrayList<>();
        byIndex.fieldNames().forEachRemaining(k -> {
            if (k.matches("\\d+")) indexList.add(Integer.parseInt(k));
        });

        // 연속 인덱스 검사 (0부터 시작해야 함)
        Collections.sort(indexList);
        for (int i = 0; i < indexList.size(); i++) {
            if (indexList.get(i) != i) {
                throw new IllegalStateException("응답 JSON 형식 오류: 인덱스는 0부터 연속이어야 함 (누락된 idx=" + i + ")");
            }
        }

        // 실제 항목 검증
        for (int idx : indexList) {
            String key = String.valueOf(idx);
            JsonNode node = byIndex.get(key);
            if (node == null || !node.isObject()) {
                throw new IllegalStateException("응답 JSON 형식 오류: byIndex[" + key + "]는 객체여야 함");
            }

            ObjectNode item = (ObjectNode) node;

            // summary
            JsonNode summaryN = item.get("summary");
            if (summaryN == null || !summaryN.isTextual() || summaryN.asText().trim().isEmpty()) {
                throw new IllegalStateException("응답 JSON 형식 오류: summary@" + key + " 누락 또는 공백");
            }
            item.put("summary", summaryN.asText().trim());

            // severity
            JsonNode severityN = item.get("severity");
            if (severityN == null || !severityN.isTextual()) {
                throw new IllegalStateException("응답 JSON 형식 오류: severity@" + key + " 누락/타입 불일치");
            }
            String sev = severityN.asText().trim().toLowerCase();
            if (!allowed.contains(sev)) {
                throw new IllegalStateException("응답 JSON 형식 오류: 허용되지 않은 severity 값 -> " + sev);
            }
            item.put("severity", sev);

            // errorId (선택 필수화)
            JsonNode errorIdN = item.get("errorId");
            if (errorIdN == null || !errorIdN.canConvertToLong()) {
                throw new IllegalStateException("응답 JSON 형식 오류: errorId@" + key + " 누락/타입 불일치");
            }

            normalized.set(key, item);
        }

        // 6️⃣ 정상화된 byIndex 반환
        ObjectNode out = mapper.createObjectNode();
        out.set("byIndex", normalized);
        return out;
    }
}
