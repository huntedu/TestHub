package com.ssafy.TestHub.controller;


import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.dto.user.*;
import com.ssafy.TestHub.jwt.JWTUtil;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.service.AnnouncementService;
import com.ssafy.TestHub.service.UserAndAnnouncementService;
import com.ssafy.TestHub.service.user.UserService;
import com.ssafy.TestHub.util.CookieUtil;
import com.ssafy.TestHub.util.CustomApiException;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/auth/user")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserService userService;
    private final AnnouncementService announcementService;
    private final UserAndAnnouncementService userAndAnnouncementService;
    private final JWTUtil jwtUtil;
    private final CookieUtil cookieUtil;
    private final EnvironmentVariableConfig evConf;

    @GetMapping
    public ResponseEntity<ResponseUserDto> getUserById(@AuthenticationPrincipal CustomUserDetails user) {
        String userId = user.getUsername();
        ResponseUserDto dto = userService.getUserById(userId);

        return ResponseEntity.ok(dto);
    }

    @PatchMapping(value = "/profile-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UpdateProfileImgDto> updateProfileImg(@RequestParam("image") MultipartFile image, @AuthenticationPrincipal CustomUserDetails user) {
        String userId = user.getUsername();
        UpdateProfileImgDto dto = new UpdateProfileImgDto("/users/"+userService.updateProfileImg(userId, image));

        return ResponseEntity.ok(dto);
    }

    @DeleteMapping(value = "/profile-image")
    public ResponseEntity<?> deleteProfileImg(@AuthenticationPrincipal CustomUserDetails user) {
        String userId = user.getUsername();
        userService.deleteProfileImg(userId);

        return ResponseEntity.ok().build();
    }

    @PatchMapping("/password")
    public ResponseEntity<?> updatePassword(@RequestBody updatePasswordDto dto, @AuthenticationPrincipal CustomUserDetails user) {
        String userId = user.getUsername();
        String oldPassword = dto.getOldPassword();
        String newPassword = dto.getNewPassword();
        userService.updatePassword(userId, oldPassword, newPassword);

        return ResponseEntity.ok().build();
    }

    @PatchMapping("/nickname")
    public ResponseEntity<?> updateNickname(@RequestBody updateNicknameDto dto, @AuthenticationPrincipal CustomUserDetails user) {
        String userId = user.getUsername();
        String nickname = dto.getNickname();
        userService.updateNickname(userId, nickname);

        return ResponseEntity.ok().build();
    }

    @PatchMapping("/profile-complete")
    public ResponseEntity<?> profileComplete(HttpServletResponse response, @RequestBody OAuthProfileCompleteDto dto, @AuthenticationPrincipal CustomUserDetails user) {
        String nickname = dto.getNickname();
        UserProvider userType = dto.getUserType();

        userService.profileComplete(user.getUsername(), nickname, userType);

        String role = userType==null ? "ROLE_USER" : "ROLE_"+userType;
        String userId = user.getUsername();
        String clientSource = "web";
        String accessToken = jwtUtil.createJwt("accessToken", userId, role, clientSource, evConf.accessExpiration * 60 * 1000L); // 예시: 1시간 유효
        String refreshToken = jwtUtil.createJwt("refreshToken", userId, role, clientSource, evConf.refreshExpiration * 60 * 1000L); // 예시: 24시간 유효

        response.setHeader("Authorization", "Bearer " + accessToken);
        response.addCookie(cookieUtil.createCookie("refreshToken", refreshToken, (int) evConf.refreshExpiration));


        return ResponseEntity.ok().build();
    }

    @PostMapping("/participation/check")
    public ResponseEntity<CheckParticipationResponseDto> checkParticipation(@RequestBody CheckParticipationDto dto, @AuthenticationPrincipal CustomUserDetails user){
        try {
            String ret = userAndAnnouncementService.checkUserParticipation(user.getUsername(), dto.getSecretKey(), dto.getUrl());
            return ResponseEntity.ok(CheckParticipationResponseDto.builder()
                    .announcementTitle(ret)
                    .check(true)
                    .build()
            );
        }
        catch (CustomApiException e) {
            return ResponseEntity.ok(CheckParticipationResponseDto.builder()
                    .announcementTitle("")
                    .check(false)
                    .build()
            );
        }
    }

    @GetMapping("/announcements")
    public ResponseEntity<?> getUserAnnouncements(@AuthenticationPrincipal CustomUserDetails user){
        var response = userService.findByAnnouncements(user.getUsername());
        return ResponseEntity.ok().body(response);
    }
}