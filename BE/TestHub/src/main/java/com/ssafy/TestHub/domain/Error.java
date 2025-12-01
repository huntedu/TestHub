package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.Enum.JiraIssueStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Error {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long errorId;   // PK

    @Column(columnDefinition = "TEXT")
    private String comment; // 코멘트

    @OneToMany(fetch = FetchType.LAZY , cascade = CascadeType.ALL , orphanRemoval = true)
    private List<Media> media; // ← 여기엔 Image 또는 Video가 들어옴 (다형성)

    private LocalDateTime createAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "report_id")
    private Report report;

    @Column(name = "status")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private JiraIssueStatus status = JiraIssueStatus.NONE;

    @Column(name = "jira_issue_key", length = 64)
    private String jiraIssueKey;

    public void setReport(Report report){
        report.getErrors().add(this);
        this.report=report;
        int eC = report.getErrorCount();
        report.setErrorCount(++eC);
    }

    public void markCreated(String issueKey) {
        this.status = JiraIssueStatus.CREATED;
        this.jiraIssueKey = issueKey;
    }
    public void markDone() {
        this.status = JiraIssueStatus.DONE;
    }
    public void markProgress() {
        this.status = JiraIssueStatus.PROGRESS;
    }
    public void markCreated() {
        this.status = JiraIssueStatus.CREATED;
    }

}


