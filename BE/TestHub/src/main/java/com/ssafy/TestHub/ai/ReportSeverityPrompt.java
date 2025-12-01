package com.ssafy.TestHub.ai;

import com.ssafy.TestHub.dto.ai.MediaItem;
import com.ssafy.TestHub.dto.report.ErrorBundleDto;
import com.ssafy.TestHub.dto.report.ReportSeveritySummary;
import com.ssafy.TestHub.util.JsonUtil;
import lombok.extern.slf4j.Slf4j;

import java.util.List;

@Slf4j
public class ReportSeverityPrompt {

    public static String reportBuild(List<ErrorBundleDto> bundles) {
        StringBuilder sb = new StringBuilder();

        if (bundles == null || bundles.isEmpty()) {
            return """
        출력은 반드시 하나의 JSON만:
        { "byIndex": {} }
        """;
        }

        sb.append("""
        역할: 당신은 QA 리포트 편집자이며 테스트 리포트의 이슈를 중요도별로 분류하는 전문가입니다.
        각 에러의 comment와 errorId를 바탕으로 Severity(중요도)를 분류하세요.

        분류 기준:
        1. Critical(치명적): 게임 진행 불가, 서버 다운, 결제 오류 등 예) 로그인 불가 / 결제 후 아이템 미지급
        2. High(높음): 주요 기능 비정상 작동, 큰 불편 예) 특정 캐릭터 스킬이 발동하지 않음
        3. Medium(중간): 플레이 가능하나 UX 저하 예) NPC 대사가 잘못 출력됨
        4. Low(낮음): 경미한 불편 예) UI 아이콘 깨짐 / 효과음 딜레이
        5. Lowest(최하): 실제 플레이에 영향 거의 없음 예) 튜토리얼 오탈자 / 픽셀 단위 UI 틀어짐

        출력 형식(반드시 하나의 JSON만, 설명/코드블록/마크다운 금지):
        {
          "byIndex": {
            "0": { "errorId": <number>, "summary": "<string>", "severity": "<critical|high|medium|low|lowest>" },
            "1": { "errorId": <number>, "summary": "<string>", "severity": "<critical|high|medium|low|lowest>" },
            ...
          }
        }

        엄격 제약:
        - byIndex 키는 0부터 시작하는 연속 인덱스 문자열이어야 하며, 총 개수는 아래 [에러 목록]의 개수와 정확히 일치해야 한다.
        - 각 항목의 errorId는 해당 idx의 errorId와 정확히 동일해야 한다(다른 값 금지).
        - severity 값은 반드시 소문자 critical|high|medium|low|lowest 중 하나여야 한다.
        - 유효한 JSON만 출력할 것(콤마/따옴표 누락 금지). JSON 외의 텍스트 금지.
        
        아래는 에러 리스트입니다:
        """);

        sb.append("\n[에러 목록]\n");
        for (int i = 0; i < bundles.size(); i++) {
            var b = bundles.get(i);
            String comment = b.comment() == null ? "" : b.comment()
                    .replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\r", " ")
                    .replace("\n", " ");
            sb.append("- idx=").append(i)
                    .append(", errorId=").append(b.errorId())
                    .append(", comment=\"").append(comment).append("\"\n");
        }

        sb.append("""
        
        주의:
        - 반드시 위 조건을 만족하는 하나의 JSON만 출력하라.
        """);

        return sb.toString();
    }

    public static String reportAllBuild(List<MediaItem> items, boolean includeImages) {
        if (includeImages) {
            return reportAllTextAndImg(items);
        } else {
            return reportAllTextOnly(items);
        }
    }


    public static String reportAllTextAndImg(List<MediaItem> items) {
        StringBuilder sb = new StringBuilder();

        sb.append("""
        역할:
            당신은 QA 리포트의 중복 항목을 군집화(그룹화)하는 전문가입니다.
            아래 항목들은 텍스트와 실제 이미지(vision)를 포함한 에러 목록입니다.
            각 항목은 별도의 이미지와 1:1로 매핑되며, imageRef(0,1,2,...)는 아래 첨부된 이미지 순서를 의미합니다.

        이미지 처리 규칙:
             - imageRef는 user 메시지 내 이미지 파트의 순서를 의미합니다.
               예: imageRef = 0 → 첫 번째 이미지, imageRef = 1 → 두 번째 이미지
             - gpt-4o-mini Vision 기능을 사용해 실제 이미지를 분석하세요.
             - UI 구성, 오류 메시지, 화면 구조, 버튼 위치, 색상, 레이아웃 등을 근거로 image_sim(0.0~1.0)을 평가합니다.
            - 이미지가 없거나 접근할 수 없으면 image_sim = 0으로 간주합니다.
            - 특정 imageRef가 손상되었거나, 이미지 URL이 유효하지 않아 분석할 수 없으면
              해당 항목은 텍스트만 기준으로 유사도를 계산하고, image_sim = 0으로 처리합니다.

        텍스트 전처리 규칙:
            - 유사도 계산 전, 모호·상투적 표현은 제거합니다.
              예: "안되는데요", "이상해요", "뭔가 이상", "버그 같아요",\s
                  "에러남", "고쳐주세요", "왜 이럼", "뭔가 안돼요"
            - 전처리 후 의미 있는 키워드(화면·기능·동작 식별 가능 단어)가 1개도 없으면
              해당 텍스트는 '극도로 모호한 텍스트'로 간주하고 text_sim = 0으로 처리합니다.
              예: 로그인, 회원가입, 결제, 팝업, 이미지 깨짐, 썸네일, 검색, 필터, 상세화면 등
            - text_sim 계산은 전처리된 텍스트 기준으로 수행합니다.

        텍스트 최소 유사도 조건:
            - 이미지가 매우 비슷하더라도, text_sim < 0.20 인 경우 다른 그룹으로 간주합니다.
            - 즉, 텍스트 의미가 거의 무관한 항목은 이미지가 같아도 병합하지 않습니다.

        유사도 계산 규칙:
            - text_sim: 텍스트 의미 유사도 (0.0~1.0)
            - image_sim: 이미지 시각 유사도 (0.0~1.0)
            - 결합 유사도 s = 0.7 * text_sim + 0.3 * image_sim   // 텍스트 비중 70%

        군집 병합 조건 (둘 중 하나라도 만족하면 병합):
            (1) image_sim >= 0.55 AND text_sim >= 0.75
            (2) s >= 0.76
            ※ 단, 위 조건을 통과하더라도 text_sim < 0.20이면 병합하지 않습니다.

        가점 규칙(최대 +0.03):
            - 동일한 화면/기능 단서가 2개 이상 등장 → text_sim +0.03
            - 이미지의 화면 구조·위치·UI가 거의 동일 → image_sim +0.03
            - 가점 후 sim 값은 최대 1.0

        예외 규칙:
            - 텍스트가 극도로 모호하고(text_sim = 0) 이미지도 없으면 단독 그룹으로 둡니다.

        타이틀 규칙:
            - 그룹 대표 타이틀은 한국어 6~12자, 명사 중심.
            - 금지어: "기타", "기타 오류", "기타 이슈", "잡건", "기타 항목", "기타 문제"
            - 공통되는 핵심 화면/기능/오류코드/행위를 반영해 작성합니다.

        [ITEMS]
            각 항목 데이터는 다음 필드를 가집니다.
            - errorId: 내부 식별자
            - nickName: 테스터 닉네임
            - index: 해당 리포트 내 순번
            - text: 에러 코멘트 텍스트
            - imageRef: 연결된 이미지 인덱스 (0부터 시작)
        """);

        // 모델이 쓰기 쉬운, 단순한 원자료 형식으로 제공
        int imageRef = 0;
        for (MediaItem m : items) {
            var k = m.key();
            String text = (m.text() == null) ? "" : m.text().replaceAll("\\s+", " ").trim();
            if (text.length() > 200) text = text.substring(0, 200) + "...";

            // 디버그 로그
            String imageUrl = (m.imageUrl() == null) ? "" : m.imageUrl();
            log.info("imageRef={} url={}", imageRef, imageUrl);
            log.info("text={}", text);

            // 이미지 URL은 여기선 직접 넘기지 않고, imageRef만 넘긴다.
            sb.append(String.format(
                    "{ \"errorId\": %d, \"nickName\": \"%s\", \"index\": %d, \"text\": \"%s\", \"imageRef\": %d }%n",
                    k.errorId(),
                    k.nickName() == null ? "" : k.nickName(),
                    k.idx(),
                    text.replace("\"", "\\\""),
                    imageRef
            ));

            imageRef++;
        }

        sb.append("""

        출력 스키마(엄격):
        - 반드시 JSON 객체만 출력합니다(문자열/코드블록/설명 금지).
        - 키는 "0","1","2",... (문자열 숫자)로 연속 부여합니다.
        - 각 값은 {"title": "<6~12자 한국어>", "items":[{"nickName":"<문자열>","index":<정수>,"errorId":<정수>}, ...]} 형태여야 합니다.
        """);

        return sb.toString();
    }

    public static String reportAllTextOnly(List<MediaItem> items) {
        StringBuilder sb = new StringBuilder();

        sb.append("""
        역할:
            당신은 QA 리포트의 중복 항목을 군집화(그룹화)하는 전문가입니다.
            아래 항목들은 텍스트 기반의 에러 목록입니다.
            이미지 정보는 사용 불가능하다고 가정하고, image_sim 은 항상 0으로 처리합니다.
        
        이미지 처리 규칙:
             - 이미지 분석은 할 수 없습니다.
             - image_sim 은 항상 0.0 으로 간주합니다.
        
        텍스트 전처리 규칙:
            - 유사도 계산 전, 모호·상투적 표현은 제거합니다.
              예: "안되는데요", "이상해요", "뭔가 이상", "버그 같아요", 
                  "에러남", "고쳐주세요", "왜 이럼", "뭔가 안돼요"
            - 전처리 후 의미 있는 키워드(화면·기능·동작 식별 가능 단어)가 1개도 없으면
              해당 텍스트는 '극도로 모호한 텍스트'로 간주하고 text_sim = 0으로 처리합니다.
              예: 로그인, 회원가입, 결제, 팝업, 이미지 깨짐, 썸네일, 검색, 필터, 상세화면 등
            - text_sim 계산은 전처리된 텍스트 기준으로 수행합니다.
        
        텍스트 최소 유사도 조건:
            - text_sim < 0.20 인 경우 다른 그룹으로 간주합니다.
        
        유사도 계산 규칙:
            - text_sim: 텍스트 의미 유사도 (0.0~1.0)
            - image_sim: 항상 0.0 으로 간주합니다.
            - 결합 유사도 s = text_sim 으로 간주합니다.  // 텍스트만으로 판단
        
        군집 병합 조건 (둘 중 하나라도 만족하면 병합):
            (1) text_sim >= 0.75
            (2) s >= 0.76   // s = text_sim 이므로 사실상 text_sim >= 0.76 과 동일
            ※ 단, 위 조건을 통과하더라도 text_sim < 0.20이면 병합하지 않습니다.
        
        가점 규칙(최대 +0.03):
            - 동일한 화면/기능 단서가 2개 이상 등장 → text_sim +0.03
            - 가점 후 sim 값은 최대 1.0
        
        예외 규칙:
            - 텍스트가 극도로 모호하고(text_sim = 0) → 단독 그룹으로 둡니다.
        
        타이틀 규칙:
            - 그룹 대표 타이틀은 한국어 6~12자, 명사 중심.
            - 금지어: "기타", "기타 오류", "기타 이슈", "잡건", "기타 항목", "기타 문제"
            - 공통되는 핵심 화면/기능/오류코드/행위를 반영해 작성합니다.
        
        [ITEMS]
            각 항목 데이터는 다음 필드를 가집니다.
            - errorId: 내부 식별자
            - nickName: 테스터 닉네임
            - index: 해당 리포트 내 순번
            - text: 에러 코멘트 텍스트
            - imageRef: 연결된 이미지 인덱스 (0부터 시작, 하지만 실제 이미지 분석은 하지 않습니다)
        """);

        int imageRef = 0;
        for (MediaItem m : items) {
            var k = m.key();
            String text = (m.text() == null) ? "" : m.text().replaceAll("\\s+", " ").trim();
            if (text.length() > 200) text = text.substring(0, 200) + "...";

            String imageUrl = (m.imageUrl() == null) ? "" : m.imageUrl();
            log.info("[TEXT-ONLY] imageRef={} url={}", imageRef, imageUrl);
            log.info("[TEXT-ONLY] text={}", text);

            sb.append(String.format(
                    "{ \"errorId\": %d, \"nickName\": \"%s\", \"index\": %d, \"text\": \"%s\", \"imageRef\": %d }%n",
                    k.errorId(),
                    k.nickName() == null ? "" : k.nickName(),
                    k.idx(),                                  // ✅ index 자리
                    text.replace("\"", "\\\""),
                    imageRef
            ));

            imageRef++;
        }

        sb.append("""
    
        출력 스키마(엄격):
        - 반드시 JSON 객체만 출력합니다(문자열/코드블록/설명 금지).
        - 키는 "0","1","2",... (문자열 숫자)로 연속 부여합니다.
        - 각 값은 {"title": "<6~12자 한국어>", "items":[{"nickName":"<문자열>","index":<정수>,"errorId":<정수>}, ...]} 형태여야 합니다.
        """);
        return sb.toString();
    }

    // Old region AI Summary 로직
    // 공고에 대한 모든 리포트 중복 유사도 검사
    // 코사인 유사도 (-1.0 ~ +1.0)
//    public static String reportAllBuild(List<MediaItem> items) {
//        StringBuilder sb = new StringBuilder();
//
//        sb.append("""
//        역할:
//            당신은 QA 리포트의 중복 항목을 군집화(그룹화)하는 전문가입니다.
//            아래 항목들은 텍스트와 실제 이미지(vision)를 포함한 에러 목록입니다.
//            각 항목은 별도의 이미지와 1:1로 매핑되며, imageRef(0,1,2,...)는 아래 첨부된 이미지 순서를 의미합니다.
//
//        이미지 처리 규칙:
//             - imageRef는 user 메시지 내 이미지 파트의 순서를 의미합니다.
//               예: imageRef = 0 → 첫 번째 이미지, imageRef = 1 → 두 번째 이미지
//             - gpt-4o-mini Vision 기능을 사용해 실제 이미지를 분석하세요.
//             - UI 구성, 오류 메시지, 화면 구조, 버튼 위치, 색상, 레이아웃 등을 근거로 image_sim(0.0~1.0)을 평가합니다.
//            - 이미지가 없거나 접근할 수 없으면 image_sim = 0으로 간주합니다.
//            - 특정 imageRef가 손상되었거나, 이미지 URL이 유효하지 않아 분석할 수 없으면
//              해당 항목은 텍스트만 기준으로 유사도를 계산하고, image_sim = 0으로 처리합니다.
//
//        텍스트 전처리 규칙:
//            - 유사도 계산 전, 모호·상투적 표현은 제거합니다.
//              예: "안되는데요", "이상해요", "뭔가 이상", "버그 같아요",\s
//                  "에러남", "고쳐주세요", "왜 이럼", "뭔가 안돼요"
//            - 전처리 후 의미 있는 키워드(화면·기능·동작 식별 가능 단어)가 1개도 없으면
//              해당 텍스트는 '극도로 모호한 텍스트'로 간주하고 text_sim = 0으로 처리합니다.
//              예: 로그인, 회원가입, 결제, 팝업, 이미지 깨짐, 썸네일, 검색, 필터, 상세화면 등
//            - text_sim 계산은 전처리된 텍스트 기준으로 수행합니다.
//
//        텍스트 최소 유사도 조건:
//            - 이미지가 매우 비슷하더라도, text_sim < 0.20 인 경우 다른 그룹으로 간주합니다.
//            - 즉, 텍스트 의미가 거의 무관한 항목은 이미지가 같아도 병합하지 않습니다.
//
//        유사도 계산 규칙:
//            - text_sim: 텍스트 의미 유사도 (0.0~1.0)
//            - image_sim: 이미지 시각 유사도 (0.0~1.0)
//            - 결합 유사도 s = 0.7 * text_sim + 0.3 * image_sim   // 텍스트 비중 70%
//
//        군집 병합 조건 (둘 중 하나라도 만족하면 병합):
//            (1) image_sim >= 0.55 AND text_sim >= 0.75
//            (2) s >= 0.76
//            ※ 단, 위 조건을 통과하더라도 text_sim < 0.20이면 병합하지 않습니다.
//
//        가점 규칙(최대 +0.03):
//            - 동일한 화면/기능 단서가 2개 이상 등장 → text_sim +0.03
//            - 이미지의 화면 구조·위치·UI가 거의 동일 → image_sim +0.03
//            - 가점 후 sim 값은 최대 1.0
//
//        예외 규칙:
//            - 텍스트가 극도로 모호하고(text_sim = 0) 이미지도 없으면 단독 그룹으로 둡니다.
//
//        타이틀 규칙:
//            - 그룹 대표 타이틀은 한국어 6~12자, 명사 중심.
//            - 금지어: "기타", "기타 오류", "기타 이슈", "잡건", "기타 항목", "기타 문제"
//            - 공통되는 핵심 화면/기능/오류코드/행위를 반영해 작성합니다.
//
//        [ITEMS]
//            각 항목 데이터는 다음 필드를 가집니다.
//            - errorId: 내부 식별자
//            - nickName: 테스터 닉네임
//            - index: 해당 리포트 내 순번
//            - text: 에러 코멘트 텍스트
//            - imageRef: 연결된 이미지 인덱스 (0부터 시작)
//        """);
//
//        // 모델이 쓰기 쉬운, 단순한 원자료 형식으로 제공
//        int imageRef = 0;
//        for (MediaItem m : items) {
//            var k = m.key();
//            String text = (m.text() == null) ? "" : m.text().replaceAll("\\s+", " ").trim();
//            if (text.length() > 200) text = text.substring(0, 200) + "...";
//
//            // 디버그 로그
//            String imageUrl = (m.imageUrl() == null) ? "" : m.imageUrl();
//            log.info("imageRef={} url={}", imageRef, imageUrl);
//            log.info("text={}", text);
//
//            // 이미지 URL은 여기선 직접 넘기지 않고, imageRef만 넘긴다.
//            sb.append(String.format(
//                    "{ \"errorId\": %d, \"nickName\": \"%s\", \"index\": %d, \"text\": \"%s\", \"imageRef\": %d }%n",
//                    k.errorId(),
//                    k.nickName() == null ? "" : k.nickName(),
//                    k.idx(),
//                    text.replace("\"", "\\\""),
//                    imageRef
//            ));
//
//            imageRef++;
//        }
//
//        sb.append("""
//
//        출력 스키마(엄격):
//        - 반드시 JSON 객체만 출력합니다(문자열/코드블록/설명 금지).
//        - 키는 "0","1","2",... (문자열 숫자)로 연속 부여합니다.
//        - 각 값은 {"title": "<6~12자 한국어>", "items":[{"nickName":"<문자열>","index":<정수>,"errorId":<정수>}, ...]} 형태여야 합니다.
//        """);
//
//        return sb.toString();
//    }
//endregions

}
