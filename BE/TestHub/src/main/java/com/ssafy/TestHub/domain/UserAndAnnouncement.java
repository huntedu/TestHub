package com.ssafy.TestHub.domain;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

import static jakarta.persistence.FetchType.LAZY;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(
        name = "user_announcement",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_user_announcement_userid_announceid",
                        columnNames = {"user_id", "announcement_id"}
                )
        }
)
public class UserAndAnnouncement {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long userAnnouncementId;

    @ManyToOne(fetch = LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;  // ✅ 이게 있어야 JOIN ua.user u 가 동작

    @ManyToOne(fetch = LAZY)
    @JoinColumn(name = "announcement_id", nullable = false)
    private Announcement announcement;

    @Column(nullable = true)
    private LocalDateTime testCompleteDate;

    @Column(nullable = false)
    private LocalDateTime testParticipationDate;

    public void setAnnouncement(Announcement announcement){
        this.announcement =announcement;
        announcement.getUserAnnouncements().add(this);
    }
}

