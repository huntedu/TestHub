package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.domain.Announcement;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static jakarta.persistence.CascadeType.ALL;

@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "announcement_ai_summary",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_announce_order", columnNames = {"announcement_id", "order_index"})
        }
)
public class AnnouncementAISummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "summary_id")
    private Long summaryId;

    // 어떤 공고의 그룹인지
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "announcement_id", nullable = false)
    private Announcement announcement;

    // JSON의 "0","1","2"... 순서 키 대응 (DB에선 빈칸 허용)
    @Column(name = "order_index", nullable = false)
    private Integer orderIndex;

    // 그룹 제목 (예: "프레임 드랍", "이미지 깨짐")
    @Column(name = "title", nullable = false, length = 100)
    private String title;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;



    // 하위 항목들
    @OneToMany(mappedBy = "summary", cascade = ALL, orphanRemoval = true)
    @OrderBy("orderIndex ASC, itemId ASC") // 컬렉션 정렬 보장
    @Builder.Default
    private List<AnnouncementAISummaryItem> items = new ArrayList<>();

    public void addItem(AnnouncementAISummaryItem item) {
        items.add(item);
        item.setSummary(this);
    }

    public void removeItem(AnnouncementAISummaryItem item) {
        items.remove(item);
        item.setSummary(null);
    }
}
