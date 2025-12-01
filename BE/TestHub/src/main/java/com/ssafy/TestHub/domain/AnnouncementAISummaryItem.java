package com.ssafy.TestHub.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter @Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "announcement_ai_summary_item",
        indexes = {
                // summary_id + order_index + item_id 로 정렬조회용
                @Index(name = "ix_summary_order", columnList = "summary_id, order_index, item_id"),
                // error_id로 역조회가 필요할 경우만 활성화
                @Index(name = "ix_error_id", columnList = "error_id")
        }
)
public class AnnouncementAISummaryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "item_id")
    private Long itemId;

    // 상위 그룹
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "summary_id", nullable = false)
    private AnnouncementAISummary summary;

    // JSON: { "errorId": <number> }
    @Column(name = "error_id", nullable = false)
    private Long errorId;

    // JSON: { "nickName": "<문자열>" }
    @Column(name = "nick_name", nullable = false, length = 50)
    private String nickName;

    // JSON: { "index": <정수> }  (리포트 내 인덱스)
    @Column(name = "index_in_report", nullable = false)
    private Integer indexInReport;

    // 그룹 내 렌더 순서(0..N). 없애도 되지만 있으면 정렬이 깔끔해짐
    @Column(name = "order_index", nullable = false)
    private Integer orderIndex;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
