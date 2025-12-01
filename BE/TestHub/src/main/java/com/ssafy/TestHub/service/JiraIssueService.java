package com.ssafy.TestHub.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.ssafy.TestHub.domain.JiraInfo;
import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.dto.jira.JiraDtos;
import com.ssafy.TestHub.repository.ErrorRepository;
import com.ssafy.TestHub.repository.JiraIssueRepository;
import com.ssafy.TestHub.repository.ProjectRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class JiraIssueService {

    private final JiraIssueRepository repo;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ErrorRepository errorRepository;

    private final WebClient web = WebClient.builder()
            .defaultHeader("Accept", "application/json")
            .build();
    private final ObjectMapper om = new ObjectMapper();

    @Value("${webhook.callback-base}")
    private String callbackBase;

    @Value("${atlassian.client-id}")
    String clientId;

    @Value("${atlassian.client-secret}")
    String clientSecret;

    @Value("${atlassian.redirect-uri}")
    String redirectUri;

    @Value("${atlassian.scopes}")
    String scopes; // 쉼표/여러 공백도 허용

    public void jiraInit(JiraDtos.@Valid JiraInitRequest req) {
        if (!req.jiraDomain().startsWith("https://") || !req.jiraDomain().endsWith(".atlassian.net")) {
            throw new IllegalArgumentException("jiraDomain must be https://*.atlassian.net");
        }
        Project project = projectRepository.findById(req.projectId())
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));
        JiraInfo info = JiraInfo.builder()
                .project(project)
                .jiraDomain(req.jiraDomain())
                .projectKey(req.projectKey())
                .build();
        repo.save(info);
    }

    public JiraDtos.JiraInfoResponse getJiraInfo(Long projectId, String userId) throws Exception {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new NoSuchElementException("존재하지 않는 유저입니다."));
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));
        ensureOwner(project, user);

        return repo.findByProject(project)
                .map(info -> new JiraDtos.JiraInfoResponse(
                        projectId,
                        info.getJiraDomain(),
                        info.getProjectKey(),
                        true
                ))
                .orElseGet(() -> new JiraDtos.JiraInfoResponse(
                        projectId,
                        null,
                        null,
                        false
                ));
    }

    public JiraDtos.JiraInfoResponse upsertJiraInfo(Long projectId, String userId, JiraDtos.@Valid JiraInfoUpdateRequest req) throws Exception {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new NoSuchElementException("존재하지 않는 유저입니다."));
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));
        ensureOwner(project, user);

        JiraInfo info = repo.findByProject(project).orElse(JiraInfo.builder().project(project).build());
        JiraInfo saved = repo.save(JiraInfo.builder()
                .jirainfoId(info.getJirainfoId())
                .project(project)
                .jiraDomain(req.jiraDomain())
                .projectKey(req.projectKey())
                .build());
        return new JiraDtos.JiraInfoResponse(projectId, saved.getJiraDomain(), saved.getProjectKey(), true);
    }

    private void ensureOwner(Project p, User user) throws Exception {
        if (p.getUser() == null || !p.getUser().equals(user)) {
            throw new Exception("프로젝트 소유자가 아닙니다.");
        }
    }

    public URI buildAuthorizeUrl(Long projectId,
                                 Long errorId,
                                 String summary,
                                 String description,
                                 String issueType,
                                 String returnUrl,
                                 String op) throws JsonProcessingException {

        String normalizedScopes = scopes == null ? "" : scopes.trim().replaceAll("[,\\s]+", " ");

        Map<String, Object> stateMap = new LinkedHashMap<>();
        stateMap.put("projectId", projectId);
        if (summary != null) stateMap.put("summary", summary);
        if (description != null) stateMap.put("description", description);
        if (issueType != null) stateMap.put("issueType", issueType);
        if (errorId != null) stateMap.put("errorId", errorId);
        if (returnUrl != null && !returnUrl.isBlank()) stateMap.put("return", returnUrl);
        if (op != null && !op.isBlank()) stateMap.put("op", op);

        String stateJson = om.writeValueAsString(stateMap);
        String state = base64Url(stateJson);

        String url = "https://auth.atlassian.com/authorize"
                + "?audience=api.atlassian.com"
                + "&client_id=" + enc(clientId)
                + "&scope=" + enc(normalizedScopes)
                + "&redirect_uri=" + enc(redirectUri)
                + "&state=" + enc(state)
                + "&response_type=code"
                + "&prompt=consent";

        return URI.create(url);
    }

    @Transactional
    public String handleOAuthCallback(String code, String stateB64) {
        try {
            if (code == null || code.isBlank()) throw new IllegalArgumentException("missing code");
            Map<String, Object> state = parseState(stateB64);
            Long projectId = ((Number) state.get("projectId")).longValue();
            String summary = Objects.toString(state.get("summary"), "");
            String op = Objects.toString(state.get("op"), "ISSUE_CREATE");
            String issueType = Objects.toString(state.get("issueType"), "Task");
            String description = Objects.toString(state.get("description"), "");

            JiraInfo info = repo.findByProject_Id(projectId)
                    .orElseThrow(() -> new IllegalArgumentException("JiraInfo not found for projectId=" + projectId));
            if (redirectUri == null || redirectUri.isBlank())
                throw new IllegalStateException("redirectUri not configured");

            // 1) code → access token
            Map<String, Object> tokenRes = web.post()
                    .uri("https://auth.atlassian.com/oauth/token")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(Map.of(
                            "grant_type", "authorization_code",
                            "client_id", clientId,
                            "client_secret", clientSecret,
                            "code", code,
                            "redirect_uri", redirectUri
                    ))
                    .retrieve()
                    .onStatus(s -> s.isError(), resp -> resp.bodyToMono(String.class).defaultIfEmpty("")
                            .flatMap(b -> Mono.error(new IllegalStateException("token_exchange:" + resp.statusCode() + ":" + b))))
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .block();

            String accessToken = Objects.toString(tokenRes.get("access_token"), null);
            if (accessToken == null) throw new IllegalStateException("token_exchange:empty_access_token");

            // 2) cloudId 찾기
            List<Map<String, Object>> resources = web.get()
                    .uri("https://api.atlassian.com/oauth/token/accessible-resources")
                    .headers(h -> h.setBearerAuth(accessToken))
                    .retrieve()
                    .onStatus(s -> s.isError(), resp -> resp.bodyToMono(String.class).defaultIfEmpty("")
                            .flatMap(b -> Mono.error(new IllegalStateException("accessible_resources:" + resp.statusCode() + ":" + b))))
                    .bodyToMono(new ParameterizedTypeReference<List<Map<String, Object>>>() {})
                    .block();

            if (resources == null || resources.isEmpty()) throw new IllegalStateException("no_accessible_resources");

            Map<String, Object> target = resources.stream()
                    .filter(r -> {
                        Object url = r.get("url");
                        return url != null && url.toString().startsWith(info.getJiraDomain());
                    })
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException("no_resource_match:" + info.getJiraDomain()));

            ensureScopesForResource(target, "manage:jira-webhook", "read:jira-work");

            String cloudId = Objects.toString(target.get("id"), null);
            if (cloudId == null) throw new IllegalStateException("cloudId_not_found");

            // 3) 권한 검사 (Create Issues)
            ensureCreateIssuePermission(accessToken, cloudId, info.getProjectKey());

            if ("WEBHOOK_REGISTER".equalsIgnoreCase(op)) {
                // 전역 웹훅만 등록
                registerGlobalWebhook(accessToken, cloudId);
                return "WEBHOOK_OK";
            } else {
                // ISSUE_CREATE
                JiraDtos.CreateIssueResponse created = createIssue3lo(
                        accessToken, cloudId, info.getProjectKey(), summary, description, issueType
                );

                // Error DB에 이슈키 매핑
                if (state.containsKey("errorId")) {
                    Long errorId = ((Number) state.get("errorId")).longValue();
                    errorRepository.findById(errorId).ifPresent(err -> {
                        err.setJiraIssueKey(created.key());
                        err.markCreated(); // 상태: CREATED or TODO
                        errorRepository.save(err);
                        log.info("[Error] {} linked to Jira issue {}", errorId, created.key());
                    });
                }

                // 이슈 생성 후에도 전역 웹훅 1개만 유지
                registerGlobalWebhook(accessToken, cloudId);
                return created.key();
            }
        } catch (Exception e) {
            String codeAndMsg = mapAtlassianError(e);
            log.warn("[JiraOAuthCallback] failed: {}", codeAndMsg, e);
            return "ERROR:" + codeAndMsg;
        }
    }

    private void ensureCreateIssuePermission(String accessToken, String cloudId, String projectKey) {
        Map<String, Object> perm = web.get()
                .uri("https://api.atlassian.com/ex/jira/" + cloudId + "/rest/api/3/mypermissions?projectKey=" + enc(projectKey) + "&permissions=CREATE_ISSUES")
                .headers(h -> h.setBearerAuth(accessToken))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();

        boolean ok = false;
        if (perm != null && perm.get("permissions") instanceof Map<?, ?> p) {
            Object ci = ((Map<?, ?>) p).get("CREATE_ISSUES");
            if (ci instanceof Map<?, ?> ciMap) {
                Object hv = ciMap.get("havePermission");
                ok = (hv instanceof Boolean) && (Boolean) hv;
            }
        }
        if (!ok) throw new IllegalStateException("no_create_issue_permission");
    }

    private String mapAtlassianError(Throwable e) {
        String msg = (e.getMessage() == null) ? "unknown" : e.getMessage();

        if (msg.contains("A maximum of 5 webhooks is allowed"))
            return "WEBHOOK_QUOTA|사용자 계정 당 단일 URL 기준 웹훅 최대 5개를 초과했습니다.";
        if (msg.contains("Only a single URL per user is allowed"))
            return "WEBHOOK_SINGLE_URL|해당 사용자에는 하나의 웹훅 URL만 허용됩니다(단일 URL 정책).";
        if (msg.contains("no_create_issue_permission") || msg.contains("403 FORBIDDEN"))
            return "FORBIDDEN_NO_PERMISSION|이 프로젝트에서 이슈를 생성할 권한이 없습니다.";
        if (msg.contains("no_resource_match"))
            return "NO_SITE_MATCH|입력한 도메인과 일치하는 Jira 사이트를 찾지 못했습니다.";
        if (msg.contains("no_accessible_resources"))
            return "NO_RESOURCES|접근 가능한 Jira 리소스가 없습니다. 권한을 확인하세요.";
        if (msg.contains("cloudId_not_found"))
            return "CLOUD_ID|Cloud ID를 찾지 못했습니다.";
        if (msg.contains("token_exchange"))
            return "TOKEN|토큰 교환에 실패했습니다.";
        if (msg.contains("accessible_resources"))
            return "ACCESSIBLE|사이트 목록 조회 실패";

        if (msg.contains("/rest/api/3/mypermissions")
                && (msg.contains("404") || msg.toLowerCase().contains("not found"))) {
            return "PROJECT_INVALID|프로젝트 키가 올바르지 않거나 접근 권한이 없습니다. 프로젝트 키를 확인하시고, 권한이 필요한 경우 Jira 관리자에게 요청해 주세요.";
        }

        if (msg.contains("401") || msg.toLowerCase().contains("unauthorized")) {
            return "TOKEN|인증에 실패했습니다. Jira 연동을 다시 승인해 주세요.";
        }

        if (msg.contains("403") || msg.toLowerCase().contains("forbidden")) {
            return "FORBIDDEN_NO_PERMISSION|요청 권한이 없습니다. Jira 프로젝트 권한을 확인해 주세요.";
        }

        if (msg.contains("404") || msg.toLowerCase().contains("not found")) {
            return "NOT_FOUND|Jira 리소스를 찾지 못했습니다. 도메인/프로젝트 키/이슈 타입을 확인해 주세요.";
        }

        if (msg.startsWith("create issue failed:")) {
            try {
                String tail = msg.substring("create issue failed:".length()).trim();
                String[] parts = tail.split("\\s+", 3);
                int status = Integer.parseInt(parts[0]);
                String body = (parts.length >= 3) ? parts[2] : (parts.length == 2 ? parts[1] : "");
                return translateJiraCreateIssueError(status, body);
            } catch (Exception ignore) {
                return "GENERIC|요청 처리 중 오류가 발생했습니다. 다시 시도해 주세요.";
            }
        }

        return "GENERIC|요청 처리 중 오류가 발생했습니다. 다시 시도해 주세요.";
    }

    // ====== 이슈 description을 위한 ADF 변환 ======
    private ObjectNode adfFromPlain(String text) {
        ObjectNode doc = om.createObjectNode();
        doc.put("version", 1);
        doc.put("type", "doc");
        ArrayNode content = doc.putArray("content");

        String[] paragraphs = (text == null ? "" : text).split("\\r?\\n");
        for (String p : paragraphs) {
            ObjectNode para = om.createObjectNode();
            para.put("type", "paragraph");
            ArrayNode pContent = para.putArray("content");
            if (!p.isBlank()) {
                ObjectNode t = om.createObjectNode();
                t.put("type", "text");
                t.put("text", p);
                pContent.add(t);
            }
            content.add(para);
        }
        return doc;
    }

    private JiraDtos.CreateIssueResponse createIssue3lo(
            String accessToken,
            String cloudId,
            String projectKey,
            String summary,
            String description,
            String issueType) {

        ObjectNode root = om.createObjectNode();
        ObjectNode fields = root.putObject("fields");
        fields.putObject("project").put("key", projectKey);
        fields.put("summary", summary);
        if (description != null && !description.isBlank()) {
            fields.set("description", adfFromPlain(description));
        }
        fields.putObject("issuetype").put("name", issueType);
        ArrayNode labels = fields.putArray("labels");
        labels.add("testhub");

        return web.post()
                .uri("https://api.atlassian.com/ex/jira/" + cloudId + "/rest/api/3/issue")
                .contentType(MediaType.APPLICATION_JSON)
                .headers(h -> h.setBearerAuth(accessToken))
                .bodyValue(root)
                .retrieve()
                .onStatus(s -> s.is4xxClientError() || s.is5xxServerError(),
                        resp -> resp.bodyToMono(String.class).defaultIfEmpty("")
                                .flatMap(b -> Mono.error(new IllegalStateException("create issue failed: "
                                        + resp.statusCode() + " " + b))))
                .bodyToMono(JiraDtos.CreateIssueResponse.class)
                .block();
    }
    private static final String GLOBAL_WEBHOOK_JQL =
            "project in projectsWhereUserHasPermission(\"Edit Issues\")";

    private void registerGlobalWebhook(String accessToken, String cloudId) {
        String currentUrl = Optional.ofNullable(resolveCurrentWebhookUrl(accessToken, cloudId))
                .orElseGet(() -> {
                    String base = Objects.requireNonNull(callbackBase, "callbackBase not configured");
                    return (base.endsWith("/") ? base.substring(0, base.length() - 1) : base) + "/api/auth/jira";
                });

        // 현재 목록 확인
        Map<String, Object> list = web.get()
                .uri("https://api.atlassian.com/ex/jira/" + cloudId + "/rest/api/3/webhook")
                .headers(h -> h.setBearerAuth(accessToken))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();

        if (list != null && list.get("values") instanceof List<?> vs) {
            boolean exists = vs.stream().anyMatch(v -> {
                if (!(v instanceof Map<?, ?> m)) return false;
                String url = Objects.toString(m.get("url"), "");
                String jql = Objects.toString(m.get("jqlFilter"), "");
                Object evsObj = m.get("events");
                List<?> evs = (evsObj instanceof List<?>) ? (List<?>) evsObj : Collections.emptyList();
                boolean hasCreateOrUpdate = evs.stream()
                        .map(o -> Objects.toString(o, ""))
                        .anyMatch(e -> e.equals("jira:issue_created") || e.equals("jira:issue_updated"));

                boolean sameJql = GLOBAL_WEBHOOK_JQL.equals(jql);

                return url.equals(currentUrl) && hasCreateOrUpdate && sameJql;
            });
            if (exists) {
                log.info("[Jira] global webhook already exists. url={}, jql={}", currentUrl, GLOBAL_WEBHOOK_JQL);
                return;
            }
        }

        // 전역 웹훅 등록(JQL 포함)
        ObjectNode body = om.createObjectNode();
        body.put("url", currentUrl);
        ArrayNode webhooks = body.putArray("webhooks");

        ObjectNode item = om.createObjectNode();
        item.put("name", "Hook-Global-TestHub");
        ArrayNode events = item.putArray("events");
        events.add("jira:issue_created");
        events.add("jira:issue_updated");
        item.put("excludeBody", false);

        // 🔥 여기에 JQL 추가
        item.put("jqlFilter", GLOBAL_WEBHOOK_JQL);

        webhooks.add(item);

        log.info("[Jira] registering GLOBAL webhook. url={}, jql={}", currentUrl, GLOBAL_WEBHOOK_JQL);
        ClientResponse resp = web.post()
                .uri("https://api.atlassian.com/ex/jira/" + cloudId + "/rest/api/3/webhook")
                .contentType(MediaType.APPLICATION_JSON)
                .headers(h -> h.setBearerAuth(accessToken))
                .bodyValue(body)
                .exchange()
                .block();

        if (resp == null) throw new RuntimeException("Webhook register failed: null response");
        String respBody = resp.bodyToMono(String.class).defaultIfEmpty("").block();
        log.info("[Jira] webhook register response: status={}, body={}", resp.statusCode(), respBody);

        if (resp.statusCode().isError() || containsSingleUrlError(respBody) || containsQuotaError(respBody)) {
            throw new RuntimeException("Webhook register failed. url=" + currentUrl + ", body=" + respBody);
        }
    }

    // Jira가 인식하는 현재 URL 추정(이미 등록된 것이 있으면 그걸 사용, 없으면 callbackBase 기준)
    private String resolveCurrentWebhookUrl(String accessToken, String cloudId) {
        String preferred = Optional.ofNullable(callbackBase)
                .map(b -> b.endsWith("/") ? b.substring(0, b.length() - 1) : b)
                .map(b -> b + "/api/auth/jira")
                .orElse(null);

        try {
            Map<String, Object> list = web.get()
                    .uri("https://api.atlassian.com/ex/jira/" + cloudId + "/rest/api/3/webhook")
                    .headers(h -> h.setBearerAuth(accessToken))
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                    .block();

            if (list != null && list.get("values") instanceof List<?> vs) {
                for (Object v : vs) {
                    if (!(v instanceof Map<?, ?> m)) continue;
                    Object url = m.get("url");
                    if (url != null && url.toString().startsWith("http")) return url.toString();
                }
            }
        } catch (Exception ignore) {}

        return preferred;
    }

    private static boolean containsQuotaError(String respBody) {
        return respBody != null && respBody.contains("A maximum of 5 webhooks is allowed");
    }

    private static boolean containsSingleUrlError(String respBody) {
        return respBody != null && respBody.contains("Only a single URL per user is allowed");
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    private static String base64Url(String s) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parseState(String b64) {
        try {
            byte[] decoded = Base64.getUrlDecoder().decode(b64);
            String json = new String(decoded, StandardCharsets.UTF_8);
            return new ObjectMapper().readValue(json, Map.class);
        } catch (Exception e) {
            throw new IllegalArgumentException("invalid state");
        }
    }

    @SuppressWarnings("unchecked")
    private static void ensureScopesForResource(Map<String, Object> resource, String... required) {
        Object scopesObj = resource.get("scopes");
        if (!(scopesObj instanceof List<?> list)) {
            throw new IllegalStateException("No scopes info returned for resource; re-consent may be required");
        }
        Set<String> granted = new HashSet<>();
        for (Object s : list) if (s != null) granted.add(s.toString());
        List<String> missing = new ArrayList<>();
        for (String r : required) if (!granted.contains(r)) missing.add(r);
        if (!missing.isEmpty()) {
            throw new IllegalStateException("Missing required scopes for this Jira site: " + missing
                    + ". Update app scopes and re-authorize (prompt=consent). Granted=" + granted);
        }
    }

    @Transactional
    public void markErrorDoneByIssueKey(String issueKey) {
        if (issueKey == null || issueKey.isBlank()) return;
        errorRepository.findByJiraIssueKey(issueKey).ifPresent(err -> {
            err.markDone();
            errorRepository.save(err);
            log.info("[Error] {} (jiraIssueKey={}) marked DONE", err.getErrorId(), issueKey);
        });
    }

    @Transactional
    public void markErrorProgressByIssueKey(String issueKey) {
        if (issueKey == null || issueKey.isBlank()) return;
        errorRepository.findByJiraIssueKey(issueKey).ifPresent(err -> {
            err.markProgress();
            errorRepository.save(err);
            log.info("[Error] {} (jiraIssueKey={}) marked PROGRESS", err.getErrorId(), issueKey);
        });
    }

    @Transactional
    public void markErrorCreatedByIssueKey(String issueKey) {
        if (issueKey == null || issueKey.isBlank()) return;
        errorRepository.findByJiraIssueKey(issueKey).ifPresent(err -> {
            err.markCreated();
            errorRepository.save(err);
            log.info("[Error] {} (jiraIssueKey={}) marked CREATED (from TODO)", err.getErrorId(), issueKey);
        });
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> tryParseJson(String s) {
        try {
            return (Map<String, Object>) new ObjectMapper().readValue(s, Map.class);
        } catch (Exception ignored) {
            return Collections.emptyMap();
        }
    }

    @SuppressWarnings("unchecked")
    private static List<String> getStringList(Object o) {
        if (o instanceof List<?> l) {
            List<String> out = new ArrayList<>();
            for (Object e : l) if (e != null) out.add(e.toString());
            return out;
        }
        return Collections.emptyList();
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> getMap(Object o) {
        return (o instanceof Map) ? (Map<String, Object>) o : Collections.emptyMap();
    }

    private String translateJiraCreateIssueError(int status, String rawBody) {
        Map<String, Object> body = tryParseJson(rawBody);
        Map<String, Object> fieldErrors = getMap(body.get("errors"));
        List<String> errorMessages = getStringList(body.get("errorMessages"));

        if (!fieldErrors.isEmpty()) {
            String descErr = Objects.toString(fieldErrors.get("description"), "");
            if (!descErr.isBlank()) {
                return "VALIDATION_DESCRIPTION|설명 필드 형식이 올바르지 않습니다. 프로젝트의 이슈 화면/스키마 설정을 확인하고, 기본 텍스트(줄바꿈 포함)만 입력해 다시 시도해 주세요.";
            }

            String sumErr = Objects.toString(fieldErrors.get("summary"), "");
            if (!sumErr.isBlank()) {
                if (sumErr.toLowerCase().contains("required") || sumErr.contains("필수")) {
                    return "SUMMARY_REQUIRED|요약(summary)은 필수입니다. 요약을 입력해 주세요.";
                }
                return "SUMMARY_INVALID|요약(summary) 값이 올바르지 않습니다. 특수문자/길이 제한 등을 확인해 주세요.";
            }

            String typeErr = Objects.toString(fieldErrors.get("issuetype"), "");
            if (!typeErr.isBlank()) {
                return "ISSUE_TYPE_INVALID|이슈 타입이 프로젝트에서 허용되지 않습니다. 프로젝트에서 사용 가능한 이슈 타입(Story/Bug/Task 등)을 확인해 주세요.";
            }

            String projectErr = Objects.toString(fieldErrors.get("project"), "");
            if (!projectErr.isBlank()) {
                return "PROJECT_INVALID|프로젝트 키가 올바르지 않거나 권한이 없습니다. 프로젝트 설정/권한을 확인해 주세요.";
            }
        }

        if (!errorMessages.isEmpty()) {
            String joined = String.join(" / ", errorMessages);
            if (joined.toLowerCase().contains("issue type")) {
                return "ISSUE_TYPE_INVALID|이슈 타입이 유효하지 않거나 이 프로젝트에서 사용할 수 없습니다.";
            }
            return "GENERIC_JIRA|" + joined;
        }

        switch (status) {
            case 400:
                return "BAD_REQUEST|입력값이 올바르지 않습니다. 필수값/필드 형식을 확인해 주세요.";
            case 401:
                return "TOKEN|인증에 실패했습니다. Jira 연동을 다시 승인해 주세요.";
            case 403:
                return "FORBIDDEN_NO_PERMISSION|이 프로젝트에서 이슈를 생성할 권한이 없습니다. Jira 권한을 확인해 주세요.";
            case 404:
                return "NOT_FOUND|Jira 리소스를 찾지 못했습니다. 프로젝트 키/사이트를 확인해 주세요.";
            case 429:
                return "RATE_LIMIT|요청이 많아 일시적으로 제한되었습니다. 잠시 후 다시 시도해 주세요.";
            case 500:
            case 502:
            case 503:
            case 504:
                return "ATLASSIAN_SERVER_ERROR|Jira 서버 측 문제로 요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
            default:
                return "GENERIC|요청 처리 중 오류가 발생했습니다. 다시 시도해 주세요.";
        }
    }
}
