package com.ssafy.TestHub.util;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.TestHub.dto.ai.AnnouncementAiCluster;
import com.ssafy.TestHub.dto.ai.AnnouncementAiEntry;
import lombok.extern.slf4j.Slf4j;

import java.io.IOException;
import java.util.*;

@Slf4j
public class JsonUtil {

    private static final ObjectMapper objectMapper = new ObjectMapper();


    /** ✅ 문자열 JSON → 제네릭 타입(List<T>, Map<K,V> 등)으로 변환 */
    public static <T> T fromJson(String json, Class<T> clazz) throws JsonProcessingException {
        return objectMapper.readValue(json, clazz);
    }

    /** JSON 문자열을 List<String>으로 변환 (예외 안전 버전) */
    public static List<String> fromJsonArray(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    /** null/빈 리스트는 "[]" 로 저장 */
    public static String toJsonArray(List<String> list) {
        try {
            if (list == null || list.isEmpty()) return "[]";
            return objectMapper.writeValueAsString(list);
        } catch (Exception e) {
            throw new IllegalArgumentException("리스트 직렬화 실패", e);
        }
    }

    /** ✅ 신버전 JSON → List<AiCluster(orderIndex, title, items)> 파싱 */
    public static List<AnnouncementAiCluster> parseClusters(String aiSummaryJson) {
        if (aiSummaryJson == null || aiSummaryJson.isBlank()) return List.of();

        try {
            JsonNode root = objectMapper.readTree(aiSummaryJson);
            if (!root.isObject()) return List.of();

            // 엔트리 모아 정렬(키: "0","1","2"...)
            List<Map.Entry<String, JsonNode>> entries = new ArrayList<>();
            root.fields().forEachRemaining(entries::add);

            List<AnnouncementAiCluster> clusters = new ArrayList<>();
            entries.stream()
                    .filter(e -> e.getKey().matches("\\d+"))
                    .sorted(Comparator.comparingInt(e -> Integer.parseInt(e.getKey())))
                    .forEach(e -> {
                        int orderIndex = Integer.parseInt(e.getKey());
                        JsonNode node = e.getValue();

                        String title = node.path("title").asText(null);
                        JsonNode itemsNode = node.path("items");
                        if (title == null || !itemsNode.isArray()) return;

                        List<AnnouncementAiEntry> items = new ArrayList<>();
                        for (JsonNode item : itemsNode) {
                            if (!item.hasNonNull("errorId")) continue;
                            long errorId = item.get("errorId").asLong();
                            String nickName = item.path("nickName").asText(null);
                            int idx = item.path("index").asInt(-1);
                            if (idx < 0) continue;

                            items.add(new AnnouncementAiEntry(errorId, nickName, idx));
                        }

                        if (!items.isEmpty()) {
                            clusters.add(new AnnouncementAiCluster(orderIndex, title, items));
                        }
                    });

            return clusters;

        } catch (Exception e) {
            log.warn("aiSummary 클러스터 파싱 실패: {}", aiSummaryJson, e);
            throw new IllegalArgumentException("aiSummary JSON 파싱 실패", e);
        }
    }

    /** 
     * reportMediaItemCreate에 사용 - Integer기반 AiEntry 생성 
     * GMS에 전체 REPORT 요약 송출 시 보내는 형식 기반 구성*/
    public static Map<Integer, AnnouncementAiEntry> parseAiSummary(String aiSummaryJson) {
        if (aiSummaryJson == null || aiSummaryJson.isBlank()) return Map.of();

        Map<Integer, AnnouncementAiEntry> result = new HashMap<>();
        try {
            JsonNode root = objectMapper.readTree(aiSummaryJson);
            if (!root.isObject()) return Map.of();

            root.fields().forEachRemaining(clusterEntry -> {
                JsonNode clusterNode = clusterEntry.getValue();
                JsonNode items = clusterNode.path("items");
                if (items == null || !items.isArray()) return;

                for (JsonNode item : items) {
                    if (!item.hasNonNull("errorId")) continue;
                    long errorId = item.get("errorId").asLong();
                    String nickName = item.path("nickName").asText(null);
                    int idx = item.path("index").asInt(-1);
                    if (idx < 0) continue;

                    // 동일 index가 여러 번 나오면 최초값 유지 (원하면 put으로 덮어쓰기)
                    result.putIfAbsent(idx, new AnnouncementAiEntry(errorId, nickName, idx));
                }
            });

            return result;
        } catch (Exception e) {
            log.warn("aiSummary 파싱 실패(신버전→byIndex): {}", aiSummaryJson, e);
            throw new IllegalArgumentException("aiSummary JSON 파싱 실패(신버전)", e);
        }
    }

}
