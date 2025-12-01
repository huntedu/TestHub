package com.ssafy.TestHub.Enum;

public enum AiSeverity {
    CRITICAL, HIGH, MEDIUM, LOW, LOWEST;

    public static AiSeverity from(String s) {
        if (s == null) return LOW; // 기본값
        return switch (s.trim().toLowerCase()) {
            case "critical" -> CRITICAL;
            case "high"     -> HIGH;
            case "medium"   -> MEDIUM;
            case "low"      -> LOW;
            case "lowest"   -> LOWEST;
            default -> LOW; // 알 수 없는 값 안전 기본값
        };
    }
}