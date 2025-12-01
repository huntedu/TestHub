package com.ssafy.TestHub.repository.user;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.*;


public interface UserRepository extends JpaRepository<User, String> {

    // 로그인 시 아이디로 사용자 찾기
    Optional<User> findByLoginId(String loginId);
    Optional<User> findByLoginIdAndAuthType(String loginId, AuthProvider authType);
    boolean existsByLoginIdAndAuthType(String loginId, AuthProvider authType);

    Optional<User> findByUserId(String userId);

    @Query("select u.userId from User u where u.loginId = :loginId and u.authType = :authType")
    Optional<String> findUserIdByLoginIdAndAuthType(@Param("loginId") String loginId,
                                                  @Param("authType") AuthProvider authType);


    /*
        테스트 유저 수 카운트
     */
    @Query("""
        SELECT COUNT(u)
        FROM User u
        WHERE u.userType = com.ssafy.TestHub.Enum.UserProvider.TESTER
    """)
    int countByUserTesterType();

}
