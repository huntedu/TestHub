package com.ssafy.TestHub.service.user;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.Enum.UserAnnouncementTestState;
import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.dto.user.*;
import com.ssafy.TestHub.repository.UserAndAnnouncementRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.RedisService;
import com.ssafy.TestHub.util.CustomApiException;
import com.ssafy.TestHub.util.ImageUtil;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RedisService redisService;
    private final UserAndAnnouncementRepository userAndAnnouncementRepository;
    private final ImageUtil imageUtil;
    private final EnvironmentVariableConfig evConf;
    private final RestTemplate restTemplate = new RestTemplate();
    private static final Set<Character> ALLOWED_SPECIAL_CHARS =
            "!\"#$%&'()*+,-./:;<=>?@[\\]^_{|}~" // `_` 도 포함
                    .chars() // IntStream
                    .mapToObj(c -> (char) c) // Stream<Character>
                    .collect(Collectors.toSet());

    public User exchangeCodeAndAuthenticate(HttpServletResponse response, String code, String clientSource, String extensionId) {
        String tokenUrl = "https://oauth2.googleapis.com/token";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
        params.add("code", code);
        params.add("client_id", evConf.chromeExtensionOAuth2ClientId);
        params.add("client_secret", evConf.chromeExtensionOAuth2ClientSecret);
        params.add("redirect_uri", evConf.chromeExtensionOAuth2ClientRedirectURI);
        params.add("grant_type", "authorization_code");

        HttpEntity<MultiValueMap<String, String>> requestEntity = new HttpEntity<>(params, headers);

        ResponseEntity<Map> tokenResponse = restTemplate.postForEntity(tokenUrl, requestEntity, Map.class);

        String oauthAccessToken = (String) tokenResponse.getBody().get("access_token");

        String userInfoUrl = "https://www.googleapis.com/oauth2/v2/userinfo";
        headers = new HttpHeaders();
        headers.setBearerAuth(oauthAccessToken);
        HttpEntity<String> userInfoEntity = new HttpEntity<>(headers);

        ResponseEntity<Map> userInfoResponse = restTemplate.exchange(userInfoUrl, HttpMethod.GET, userInfoEntity, Map.class);

        String userEmail = (String) userInfoResponse.getBody().get("email");

        return userRepository.findByLoginIdAndAuthType(userEmail, AuthProvider.GOOGLE)
                .orElseGet(() -> {
                    String id = UUID.randomUUID().toString();
                    User newUser = User.builder()
                            .userId(id)
                            .loginId(userEmail)
                            .nickname("User_"+id.substring(0,6))
                            .authType(AuthProvider.GOOGLE)
                            .isLock(false)
                            .build();

                    return userRepository.save(newUser);
                });
    }

    @Transactional
    public User signup(String loginId, String rawPassword, String nickname, UserProvider userType, String code) {
        if (userRepository.existsByLoginIdAndAuthType(loginId, AuthProvider.LOCAL)) {
            throw new CustomApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        redisService.verifyCode("aSuccess:", loginId, code);
        passwordVerify(rawPassword);
        redisService.removeEmailCode("aSuccess:", loginId);

        User user = User.builder()
                .userId(UUID.randomUUID().toString())
                .loginId(loginId)
                .password(passwordEncoder.encode(rawPassword))
                .nickname(nickname)
                .authType(AuthProvider.LOCAL)
                .userType(userType)
                .isLock(false)
                .build();

        try {
            return userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            throw new CustomApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }
    }

    private void passwordVerify(String password) {
        if (password == null || password.length() < evConf.passwordMinLength) {
            throw new CustomApiException(ErrorCode.USER_PASSWORD_INVALID);
        }

        for (char c : password.toCharArray()) {
            if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
                continue;
            }

            if (c >= '0' && c <= '9') {
                continue;
            }

            if (ALLOWED_SPECIAL_CHARS.contains(c)) {
                continue;
            }

            throw new CustomApiException(ErrorCode.USER_PASSWORD_INVALID);
        }
    }

    public void checkDuplicateLoginId(String loginId) {
        if (!userRepository.existsByLoginIdAndAuthType(loginId, AuthProvider.LOCAL)) {
            throw new CustomApiException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }
    }

    public void login(LoginDto loginDto) {
        User user = userRepository.findByLoginIdAndAuthType(loginDto.getLoginId(), AuthProvider.LOCAL)
                .orElseThrow(() -> new CustomApiException(ErrorCode.AUTH_INVALID_CREDENTIALS));
        if (user.isLock())
            throw new CustomApiException(ErrorCode.ACCOUNT_LOCKED);

        if (!passwordEncoder.matches(loginDto.getPassword(), user.getPassword())){
            long loginFailCount = redisService.incrementLoginFailureCount(loginDto.getLoginId());
            if (loginFailCount>=evConf.loginFailLimit) {
                user.changeIsLock(true);
                throw new CustomApiException(ErrorCode.ACCOUNT_LOCKED);
            }
            else
                throw new CustomApiException(ErrorCode.AUTH_INVALID_CREDENTIALS);
        }
        redisService.resetLoginFailureCount(loginDto.getLoginId());
    }

    public ResponseUserDto getUserById(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));
        return ResponseUserDto.builder()
                .email(user.getLoginId())
                .nickname(user.getNickname())
                .profileImgPath("/users/"+user.getProfileImgPath())
                .build();
    }

    @Transactional
    public void updatePassword(String userId, String oldPassword, String newPassword) {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));
        if (passwordEncoder.matches(oldPassword, user.getPassword())) {
            passwordVerify(newPassword);
            user.changePassword(passwordEncoder.encode(newPassword));
        }
        else throw new CustomApiException(ErrorCode.USER_PASSWORD_MISMATCH);
    }

    @Transactional
    public void updateNickname(String userId, String nickname) {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));
        user.changeNickname(nickname);
    }

    @Transactional
    public void recover(String loginId, String password, String code) {
        redisService.verifyCode("rSuccess:", loginId, code);
        passwordVerify(password);
        redisService.removeEmailCode("rSuccess:", loginId);

        User user = userRepository.findByLoginIdAndAuthType(loginId, AuthProvider.LOCAL)
                .orElseThrow(() -> new CustomApiException(ErrorCode.EMAIL_NOT_EXIST));
//                .orElseThrow(() -> new CustomApiException(ErrorCode.INTERNAL_SERVER_ERROR));
        user.changePassword(passwordEncoder.encode(password));
        user.changeIsLock(false);
    }

    @Transactional
    public void profileComplete(String userId, String nickname, UserProvider userType) {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));

        if (user.getNickname()!=null&&user.getUserType()!=null)
            throw new CustomApiException(ErrorCode.INVALID_REQUEST_STATE);
        user.changeNickname(nickname);
        user.changeUserType(userType);
    }

    public List<UserAnnouncementResponseDto> findByAnnouncements(String userId) {
        var list = userAndAnnouncementRepository
                .findAllByUserIdWithAnnouncement(userId);

        if(list.isEmpty()){
            log.info("해당하는 유저 관련 신청 공고가 없습니다.");
            return new ArrayList<>();
        }

        LocalDateTime now = LocalDateTime.now();

        return list.stream()
                .map(ua -> {
                    Announcement a = ua.getAnnouncement();

                    UserAnnouncementTestState state;
                    if (ua.getTestCompleteDate() != null) {
                        // ✅ 완료한 경우
                        state = UserAnnouncementTestState.COMPLETED;
                    } else if (now.isBefore(a.getTestEndDate())) {
                        // ✅ 마감일 전이고 아직 완료 안함 → 진행 중
                        state = UserAnnouncementTestState.IN_PROGRESS;
                    } else {
                        // ✅ 마감일 지났는데 완료도 안함 → 실패
                        state = UserAnnouncementTestState.FAIL;
                    }

                    return UserAnnouncementResponseDto.builder()
                            .title(a.getTitle())
                            .testSecretKey(a.getTestSecretKey())
                            .announcementId(a.getAnnouncementId())
                            .createdAt(a.getCreatedAt())
                            .testEndDate(a.getTestEndDate())
                            .userAnnouncementState(state)
                            .testLink(a.getTestLink())
                            .build();
                })
                .toList();
    }

    @Transactional
    public String updateProfileImg(String userId, MultipartFile image) {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));

        String imgPath = imageUtil.userProfileImageSave(image, userId);
        user.changeProfileImgPath(imgPath);

        return imgPath;
    }

    @Transactional
    public void deleteProfileImg(String userId) {
        User user = userRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomApiException(ErrorCode.USER_NOT_FOUND));
        user.changeProfileImgPath(null);
    }
}
