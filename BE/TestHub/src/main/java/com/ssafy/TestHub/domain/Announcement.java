package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.EntityListener.AnnouncementEntityListner;
import com.ssafy.TestHub.EntityListener.ProjectEntityListner;
import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.TestAnnounceState;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AnnouncementEntityListner.class)
public class Announcement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long announcementId;  // 아이디
    @Column(nullable = false)
    private String userId;            // 유저 ID (내가 신청한 공고에 내가 신청하는 것을 막기 위해 사용)
    private String relativeDirectory;
    @ManyToOne
    @JoinColumn(name = "project_id")
    private Project project;
    @Column(nullable = false)
    private String title;                         // 제목
    @Column(nullable = false)
    private String representativeImageUrl;        // 대표이미지
    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "image_id")
    private Image representativeImage;
    @Column(columnDefinition = "TEXT" , nullable = false)
    private String description;                   // 소개
    @Column(columnDefinition = "TEXT" , nullable = false)
    private String testGoal;                      // 테스트 목표
    @Column(nullable = false)
    private LocalDateTime createdAt;              // 등록일
    @Column(nullable = false)
    private LocalDateTime testEndDate;            // 테스트 마감일
    @Column(nullable = false)
    @Setter
    private LocalDateTime recruitEndDate;         // 모집 마감일
    @Builder.Default
    private Integer testMaxApplicant=1;           // 테스트 최대인원
    @Builder.Default
    @Setter
    private Integer testApplicant=0;                // 테스트 신청인원
    @Builder.Default
    private Integer completedParticipants=0;        // 테스트 완료인원 (old 지워질 예정)
    @Column(nullable = false)
    private String testLink;                      // 테스트 링크
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)   
    @Setter
    private AnnouncementStatus announcementStatus; // 공고 상태
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    @Setter
    private TestAnnounceState testAnnounceState;    // 공고 테스트 상태
    @Column(columnDefinition = "TEXT")
    private String testNotice;                    // 테스트 유의사항
    @Builder.Default
    private int testPayment = 0;                      // 테스트 지불 비용
    @Builder.Default
    private Integer reportCount=0;                  // 리포트 수
    @Setter
    private String testSecretKey;
    @Setter
    private LocalDateTime reportAiSummaryCompleteDate;    //전체 공고 ai 요약 완료

    // 🔹 1:N 관계 (하나의 공고에 여러 Report)
    @OneToMany(mappedBy = "announcement", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @Builder.Default
    private List<Report> reports = new ArrayList<>();

    @OneToMany(mappedBy = "announcement", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @Setter
    @Builder.Default
    private List<UserAndAnnouncement> userAnnouncements = new ArrayList<>();

    @OneToMany(mappedBy = "announcement", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @Builder.Default
    private List<AnnouncementAISummary> announcementAISummarys = new ArrayList<>();

    public void addAnnouncementAiSummary(AnnouncementAISummary announcementAISummary){
        announcementAISummarys.add(announcementAISummary);
        announcementAISummary.setAnnouncement(this);
    }

    @Column(name = "duplicate_status", nullable = false)
    @Builder.Default
    private boolean duplicate_status = false;
}
