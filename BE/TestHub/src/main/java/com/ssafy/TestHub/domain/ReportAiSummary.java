package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.Enum.AiSeverity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "report_ai_summary",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_report_order", columnNames = {"report_id","order_index"})
        })
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportAiSummary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 어떤 Report의 요약인지
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private Report report;

    // JSON의 byIndex 키 값 (정수), UI 정렬 및 유니크 제약에 사용
    @Column(name = "order_index", nullable = false)
    private int orderIndex;

    // AI가 생성한 한 줄 요약
    @Column(name = "summary", length = 500, nullable = false)
    private String summary;

    // 해당하는 리포트 Error
    private Long errorId;

    // 심각도 (문자열 Enum)
    @Enumerated(EnumType.STRING)
    @Column(name = "severity", length = 16, nullable = false)
    private AiSeverity severity;

    public void addReport(Report report){
        report.getReportAiSummaries().add(this);
        this.report=report;
    }
}

