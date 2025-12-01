package com.ssafy.TestHub.dto.ai;

import java.util.List;

public record AnnouncementAiCluster(int orderIndex, String title, List<AnnouncementAiEntry> items) {}
