package com.ssafy.TestHub.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.ssafy.TestHub.dto.jira.JiraDtos;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.service.JiraIssueService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Collections;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;

@Slf4j
@RestController
@RequestMapping("/api/auth/jira")
@RequiredArgsConstructor
public class JiraIssueController {

    private final JiraIssueService service;

    @Value("${app.allowed-return-origin:http://localhost:5173}")
    private String allowedReturnOrigin;

    @GetMapping("/oauth/start")
    public ResponseEntity<Void> startOAuth(@RequestParam Long projectId,
                                           @RequestParam(required = false) String summary,
                                           @RequestParam(required = false) String description,
                                           @RequestParam(required = false) String issueType,
                                           @RequestParam(required = false) Long errorId,
                                           @RequestParam(name = "return", required = false) String returnUrl,
                                           @RequestParam(defaultValue = "ISSUE_CREATE") String op
    ) throws JsonProcessingException {
        URI authorize = service.buildAuthorizeUrl(projectId, errorId, summary, description, issueType, returnUrl, op);
        return ResponseEntity.status(HttpStatus.FOUND).location(authorize).build();
    }

    @GetMapping("/oauth/callback")
    public ResponseEntity<Void> oauthCallback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error,
            @RequestParam(name = "error_description", required = false) String errorDescription
    ) {
        String returnUrl = null;
        String op = null;

        // state 에서 return, op 복원 (성공/실패 상관없이 공통)
        if (state != null) {
            try {
                byte[] decoded = java.util.Base64.getUrlDecoder().decode(state);
                String json = new String(decoded, java.nio.charset.StandardCharsets.UTF_8);
                Map<?, ?> m = new com.fasterxml.jackson.databind.ObjectMapper().readValue(json, Map.class);
                Object r = m.get("return");
                if (r != null) returnUrl = r.toString();
                Object o = m.get("op");
                if (o != null) op = o.toString();
            } catch (Exception ignore) {}
        }

        // returnUrl 이 비어있거나 안전하지 않으면 기본값
        if (returnUrl == null || !isSafeReturn(returnUrl)) {
            returnUrl = java.util.Objects.requireNonNullElse(allowedReturnOrigin, "https://k13b206.p.ssafy.io");
        }

        // 1) 사용자가 취소했거나 에러가 난 경우 (code 없음 OR error 파라미터 존재)
        if (code == null || !code.isBlank() && error != null) {
            String msg = (errorDescription != null && !errorDescription.isBlank())
                    ? errorDescription
                    : "사용자가 Jira 연동을 취소했습니다.";
            String dest = appendParam(returnUrl, "jiraError", msg);
            dest = appendParam(dest, "jiraErrorCode", error != null ? error : "OAUTH_CANCELED");
            if (op != null) dest = appendParam(dest, "op", op);

            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(java.net.URI.create(dest))
                    .build();
        }

        // 2) 정상적으로 code 가 있는 경우 기존 로직 실행
        String result = service.handleOAuthCallback(code, state);

        String dest;
        if (result.startsWith("ERROR:")) {
            String payload = result.substring("ERROR:".length()); // CODE|MESSAGE
            String[] parts = payload.split("\\|", 2);
            String codePart = parts.length > 0 ? parts[0] : "GENERIC";
            String msgPart = parts.length > 1 ? parts[1] : "에러가 발생했습니다.";

            dest = appendParam(returnUrl, "jiraError", msgPart);
            dest = appendParam(dest, "jiraErrorCode", codePart);
            if (op != null) dest = appendParam(dest, "op", op);
        } else {
            dest = appendParam(returnUrl,
                    (op != null && op.equals("WEBHOOK_REGISTER")) ? "jiraWebhook" : "jiraIssueKey",
                    result);
            if (op != null) dest = appendParam(dest, "op", op);
        }

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(java.net.URI.create(dest))
                .build();
    }


    private boolean isSafeReturn(String url) {
        if (url == null) return false;
        if (allowedReturnOrigin == null || allowedReturnOrigin.isBlank()) return false;
        return url.startsWith(allowedReturnOrigin);
    }

    private static String appendParam(String url, String k, String v) {
        String sep = url.contains("?") ? "&" : "?";
        return url + sep + java.net.URLEncoder.encode(k, java.nio.charset.StandardCharsets.UTF_8)
                + "=" + java.net.URLEncoder.encode(v, java.nio.charset.StandardCharsets.UTF_8);
    }

    @PostMapping("/init")
    public ResponseEntity<?> init(@RequestBody @Valid JiraDtos.JiraInitRequest req) {
        try {
            service.jiraInit(req);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    @GetMapping("/{projectId}")
    public ResponseEntity<JiraDtos.JiraInfoResponse> get(
            @PathVariable Long projectId,
            @AuthenticationPrincipal CustomUserDetails user
    ) throws Exception {
        JiraDtos.JiraInfoResponse info;
        try {
            info = service.getJiraInfo(projectId, user.getUsername());
        } catch (NoSuchElementException e) {
            // 아직 지라 설정이 없는 경우 → 에러가 아니라 "미설정 상태"로 응답
            info = JiraDtos.JiraInfoResponse.builder()
                    .configured(false)
                    .jiraDomain(null)
                    .projectKey(null)
                    .build();
        }

        return ResponseEntity.ok(info);
    }

    @PatchMapping("/{projectId}")
    public ResponseEntity<JiraDtos.JiraInfoResponse> upsert(
            @PathVariable Long projectId,
            @RequestBody @Valid JiraDtos.JiraInfoUpdateRequest req,
            @AuthenticationPrincipal CustomUserDetails user
    ) throws Exception {
        return ResponseEntity.ok(service.upsertJiraInfo(projectId, user.getUsername(), req));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> webhook(
            @RequestParam(value = "token", required = false) String token,
            @RequestParam(value = "projectKey", required = false) String projectKey,
            @RequestParam(value = "issueKey", required = false) String issueKey,
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {

        log.info("[Webhook] incoming from {} qs(projectKey={}, issueKey={})",
                request.getRemoteAddr(), projectKey, issueKey);

        // 쿼리스트링 기반 토큰 검증(있을 때만 동작)
        if (token != null && projectKey != null) {
            if (!Objects.equals(token, Integer.toHexString(("testhub:" + projectKey).hashCode()))) {
                log.warn("[Webhook] token mismatch. qs(projectKey={}, issueKey={})", projectKey, issueKey);
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }

        String event = Objects.toString(body.getOrDefault("webhookEvent", "unknown"), "unknown");
        Map<String, Object> issue = safeMap(body.get("issue"));
        Map<String, Object> fields = safeMap(issue.get("fields"));
        Map<String, Object> status = safeMap(fields.get("status"));
        Map<String, Object> project = safeMap(fields.get("project"));

        String payloadIssueKey = Objects.toString(issue.get("key"), null);
        String payloadProjectKey = Objects.toString(project.get("key"), null);
        String payloadStatus = Objects.toString(status.get("name"), null);
        Map<String, Object> statusCategory = safeMap(status.get("statusCategory"));
        String statusCategoryKey = Objects.toString(statusCategory.get("key"), null); // "done" | "new" | ...

        log.info("[Webhook] ok: event={}, payload.issue.key={}, payload.project.key={}, payload.status={} (category={})",
                event, payloadIssueKey, payloadProjectKey, payloadStatus, statusCategoryKey);

        if ("jira:issue_created".equals(event)) {
            log.info("[Webhook] ISSUE CREATED: {}", payloadIssueKey);
        }

        if ("jira:issue_updated".equals(event)) {
            boolean isDoneByName = payloadStatus != null && payloadStatus.equalsIgnoreCase("Done");
            boolean isDoneByCategory = statusCategoryKey != null && statusCategoryKey.equalsIgnoreCase("done");

            boolean isProgressByName = payloadStatus != null && payloadStatus.equalsIgnoreCase("In Progress");
            boolean isProgressByCategory = statusCategoryKey != null && statusCategoryKey.equalsIgnoreCase("indeterminate");

            boolean isTodoByName = payloadStatus != null &&
                    (payloadStatus.equalsIgnoreCase("To Do") || payloadStatus.equalsIgnoreCase("Todo"));
            boolean isTodoByCategory = statusCategoryKey != null && statusCategoryKey.equalsIgnoreCase("new");

            String key = (payloadIssueKey != null) ? payloadIssueKey : issueKey;

            if (isDoneByName || isDoneByCategory) {
                try {
                    service.markErrorDoneByIssueKey(key);
                } catch (Exception e) {
                    log.warn("[Webhook] mark DONE failed for issueKey={}: {}", key, e.toString());
                }
                return ResponseEntity.ok().build();
            }

            if (isProgressByName || isProgressByCategory) {
                try {
                    service.markErrorProgressByIssueKey(key);
                } catch (Exception e) {
                    log.warn("[Webhook] mark PROGRESS failed for issueKey={}: {}", key, e.toString());
                }
                return ResponseEntity.ok().build();
            }

            if (isTodoByName || isTodoByCategory) {
                try {
                    service.markErrorCreatedByIssueKey(key);
                } catch (Exception e) {
                    log.warn("[Webhook] mark CREATED(TODO) failed for issueKey={}: {}", key, e.toString());
                }
            }
        }

        return ResponseEntity.ok().build();
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> safeMap(Object o) {
        return (o instanceof Map) ? (Map<String, Object>) o : Collections.emptyMap();
    }
}
