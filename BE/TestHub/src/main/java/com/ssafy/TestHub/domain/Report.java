package com.ssafy.TestHub.domain;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long reportId;   // 아이디

    @Column(columnDefinition = "TEXT")
    private String overallReview;     // 총평

    @Setter
    @Builder.Default
    private Integer errorCount=0;       // 에러 수
    private Integer evaluationScore;  // 평가 점수

    // 🔹 1:N 관계 (하나의 Report에 여러 Error)
    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createAt ASC, errorId ASC")
    @Builder.Default
    private List<Error> errors = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "announcement_id")
    Announcement announcement;

    @OneToMany(mappedBy = "report",cascade = CascadeType.REMOVE, orphanRemoval = true)
    @Builder.Default
    List<ReportAiSummary> reportAiSummaries = new ArrayList<>();

}
