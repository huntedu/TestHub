package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.UserProvider;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "user",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_user_loginid_authtype",
                        columnNames = {"login_id", "auth_type"}
                )
        }
)
@Getter @Setter
@NoArgsConstructor
@AllArgsConstructor @Builder
public class User {
    @Id
    private String userId;

    @Column(name = "login_id", nullable = false)
    private String loginId;     // 로그인용 ID

    // TODO: password null 제약 조건 삭제에 따른 login signup 애플리케이션 부분에서 호가인 필요
    private String password; // BCrypt 등 해시 저장

    @Column(nullable = false)
    private String nickname;

    @Enumerated(EnumType.STRING)
    private UserProvider userType;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private AuthProvider authType=AuthProvider.LOCAL;

    private String profileImgPath;

    @Column(nullable = false)
    private boolean isLock;

    public void changePassword(String encodedPw) { this.password = encodedPw; }

    public void changeNickname(String nickname) { this.nickname = nickname; }

    public void changeUserType(UserProvider userType) { this.userType = userType; }

    public void changeProfileImgPath(String imgPath) { this.profileImgPath = imgPath; }

    public void changeIsLock(boolean isLock) { this.isLock = isLock; }
}
