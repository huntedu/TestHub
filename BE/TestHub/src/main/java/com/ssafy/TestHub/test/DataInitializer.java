package com.ssafy.TestHub.test;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.controller.ProjectController;
import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.domain.Report;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.dto.ai.AnnouncementAiCluster;
import com.ssafy.TestHub.dto.announcement.AnnouncementUploadRequestDto;
import com.ssafy.TestHub.dto.error.ErrorUploadDto;
import com.ssafy.TestHub.dto.error.ErrorUploadRequestDto;
import com.ssafy.TestHub.dto.project.ProjectSaveRequestDto;
import com.ssafy.TestHub.dto.report.ReportUploadRequestDto;
import com.ssafy.TestHub.dto.user.SignupDto;
import com.ssafy.TestHub.repository.AnnouncementRepositoy;
import com.ssafy.TestHub.repository.ProjectRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.AiService;
import com.ssafy.TestHub.service.AnnouncementService;
import com.ssafy.TestHub.service.ProjectService;
import com.ssafy.TestHub.service.ReportService;
import com.ssafy.TestHub.service.user.UserService;
import com.ssafy.TestHub.util.JsonUtil;
import com.ssafy.TestHub.util.SecretkeyUtil;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final ProjectService projectService;
    private final UserRepository userRepository;
    private final AnnouncementService announcementService;
    private final AnnouncementRepositoy announcementRepositoy;
    private final ReportService reportService;
    private final AiService aiService;
    private final PasswordEncoder pe;

    @Value("${data.initializing.process}")
    private boolean isProcess;
    public User user;
    public List<User> users = new ArrayList<>();
    private String loginId = "kim125";
    private List<Project> projects = new ArrayList<>();
    private List<Announcement> announcements = new ArrayList<>();

    @Override
    public void run(String... args) {
        try{
            log.info(" "+isProcess);
            if(!isProcess){
                try{
                    user = userRepository.findByLoginId(loginId).orElseThrow();
                    //aiService.reportAllSummary(1L);
                }catch (Exception e){
                    log.warn("해당하는 아이디가 없습니다.");
                    e.printStackTrace();
                }
                return;
            }
            UserSave();
            projectSave();
            announceSave();
            applyAnnouncement();
            //reportSave();
            //announcementSummarySave();
        }catch (Exception e){
            log.error(e.getMessage());
        }
    }


    public void UserSave() {
        user = userRepository.save(User.builder()
                .userId(UUID.randomUUID().toString())
                .loginId("kim123")
                .password(pe.encode("pass!@#"))
                .nickname("건돌이")
                .userType(UserProvider.DEVELOPER)
                .authType(AuthProvider.LOCAL)
                .profileImgPath(null)
                .isLock(false)
                .build());
        users.add(user);
        var u =userRepository.save(User.builder()
                .userId(UUID.randomUUID().toString())
                .loginId("kim125")
                .password(pe.encode("pass!@#"))
                .nickname("이유진")
                .userType(UserProvider.TESTER)
                .authType(AuthProvider.LOCAL)
                .profileImgPath(null)
                .isLock(false)
                .build());
        users.add(u);
        u= userRepository.save(User.builder()
                .userId(UUID.randomUUID().toString())
                .loginId("kim133")
                .password(pe.encode("pass!@#"))
                .nickname("김승호")
                .userType(UserProvider.DEVELOPER)
                .authType(AuthProvider.LOCAL)
                .profileImgPath(null)
                .isLock(false)
                .build());
        users.add(u);
        u = userRepository.save(User.builder()
                .userId(UUID.randomUUID().toString())
                .loginId("kim255")
                .password(pe.encode("pass!@#"))
                .nickname("환태")
                .userType(UserProvider.DEVELOPER)
                .authType(AuthProvider.LOCAL)
                .profileImgPath(null)
                .isLock(false)
                .build());
        users.add(u);

    }

    public void projectSave(){
        String userId = user.getUserId();

        // 1️⃣ 더미 DTO 생성
        ProjectSaveRequestDto dto1 = ProjectSaveRequestDto.builder()
                .title("김건 프로젝트")
                .build();
        projects.add(projectService.save(dto1 , userId));

        ProjectSaveRequestDto dto2 = ProjectSaveRequestDto.builder()
                .title("이수현 프로젝트")
                .build();
        projects.add(projectService.save(dto2 , userId));

        ProjectSaveRequestDto dto3 = ProjectSaveRequestDto.builder()
                .title("박지호 프로젝트")
                .build();
        projects.add(projectService.save(dto3 , userId));

        ProjectSaveRequestDto dto4 = ProjectSaveRequestDto.builder()
                .title("최은지 프로젝트")
                .build();
        projects.add(projectService.save(dto4 , userId));
    }

    public void announceSave() throws IOException {
        // 이미지 없이 저장하려 하면 IllegalArgumentException이 발생하므로
        // 실제 테스트에서는 가짜 MultipartFile 객체를 만들어줍니다.
        // (예: MockMultipartFile 사용)
        for (Project project : projects) {

            ClassPathResource resource = new ClassPathResource("static/images/default.png");

            MultipartFile multipartFile = loadDefaultImage(resource);

            // ✅ 첫 번째 Announcement
            AnnouncementUploadRequestDto dto1 = AnnouncementUploadRequestDto.builder()
                    .title(project.getTitle() + " - 공고 1")
                    .projectId(project.getId())
                    .description(project.getTitle() + "의 첫 번째 테스트 공고입니다.")
                    .testGoals(List.of("UI 테스트", "버그 리포트 작성"))
                    .testNotices(List.of("테스트 참여 전 계정 필수", "모바일 환경 권장"))
                    .testEndDate(LocalDateTime.now().plusDays(7))
                    .recruitEndDate(LocalDateTime.now().plusDays(3))
                    .testMaxApplicant(1)
                    .testPayment(5000)
                    .testLink("https://example.com/test/" + project.getId())
                    .build();

            announcements.add(announcementService.save(dto1, multipartFile , project.getUser().getUserId()));

            // ✅ 두 번째 Announcement
            AnnouncementUploadRequestDto dto2 = AnnouncementUploadRequestDto.builder()
                    .title(project.getTitle() + " - 공고 2")
                    .projectId(project.getId())
                    .description(project.getTitle() + "의 두 번째 테스트 공고입니다.")
                    .testGoals(List.of("UX 피드백 수집", "성능 평가"))
                    .testNotices(List.of("데스크탑 환경 권장", "결과 제출 기한 엄수"))
                    .testEndDate(LocalDateTime.now().plusDays(10))
                    .recruitEndDate(LocalDateTime.now().plusDays(5))
                    .testMaxApplicant(1)
                    .testPayment(8000)
                    .testLink("https://example.com/test/" + project.getId() + "/2")
                    .build();

            announcements.add(announcementService.save(dto2, multipartFile, project.getUser().getUserId()));

            log.info("✅ 프로젝트 '{}' 에 공고 2개 생성 완료", project.getTitle());
        }
    }

    public void applyAnnouncement() {
        // 공고마다 1명씩 신청
        for (Announcement ann : announcements) {
            String ownerId = ann.getUserId();

            // 소유자가 아닌 첫 번째 유저를 고른다
            User applicant = users.stream()
                    .filter(u -> !u.getUserId().equals(ownerId))
                    .findFirst()
                    .orElse(null);

            if (applicant == null) {
                log.warn("신청 가능한 유저가 없습니다. 공고ID={}", ann.getAnnouncementId());
                continue;
            }

            try {
                announcementService.applyToAnnouncement(applicant.getUserId(), ann.getAnnouncementId());
                log.info("✅ 공고ID={} 에 유저ID={} 신청 완료", ann.getAnnouncementId(), applicant.getUserId());
            } catch (IllegalStateException|DataIntegrityViolationException e) {
                // 자기 공고 신청이거나, 이미 신청된 경우 등
                log.warn("⚠️ 공고ID={} 유저ID={} 신청 실패: {}", ann.getAnnouncementId(), applicant.getUserId(), e.getMessage());
            } catch (Exception e) {
                log.error("❌ 공고ID={} 유저ID={} 신청 중 오류: {}", ann.getAnnouncementId(), applicant.getUserId(), e.toString());
            }
        }
    }

    private static final String REPORT_MEDIA_DIR = "src/main/resources/static/test-media/error1";

    public void reportSave() {

        Path localDir = resolveLocalMediaDir();
        // 1️⃣ 공통 미디어 로드
        List<MultipartFile> commonMedia = loadMediaFiles(localDir.toString());

        if (commonMedia.isEmpty()) {
            log.warn("로컬 미디어 폴더가 비었거나 존재하지 않습니다: {} → classpath로 폴백 시도", localDir);
            commonMedia = loadMediaFilesFromClasspath("classpath:/static/test-media/error1/*.*");
            if (commonMedia.isEmpty()) {
                log.warn("클래스패스에서도 미디어를 찾지 못했습니다. 리포트 저장을 건너뜁니다.");
                return;
            }
        }

        for (Announcement ann : announcements) {
            try {

                String ownerId = ann.getUserId();

                User reporter = users.stream()
                        .filter(u -> !u.getUserId().equals(ownerId))
                        .findFirst()
                        .orElse(null);

                if (reporter == null) {
                    log.warn("리포트 작성 가능한 유저가 없습니다. 공고ID={}", ann.getAnnouncementId());
                    continue;
                }

                ensureApplied(reporter.getUserId(), ann.getAnnouncementId());
                LocalDateTime now = LocalDateTime.now();
                LocalDateTime plus1min = now.plusMinutes(1);    // 현재 시간 + 1분
                LocalDateTime plus2min = now.plusMinutes(2);    // 현재 시간 + 2분
                LocalDateTime plus3min = now.plusMinutes(3);    // 현재 시간 + 3분
                log.info("영상 짜르기 : "+commonMedia.get(1).getOriginalFilename());
                // 2️⃣ ErrorUploadRequestDto (mediaIdx 기반 JSON DTO 생성)
                var e1 = ErrorUploadRequestDto.builder()
                        .comment("버튼 클릭 시 앱이 종료됩니다.")
                        .mediaIdx(List.of(0)) // 공통 파일 인덱스
                        .durations(List.of(-1))
                        .createAt(plus1min)
                        .build();

                var e2 = ErrorUploadRequestDto.builder()
                        .comment("상세 페이지 이미지가 깨져 보입니다.")
                        .durations(List.of(-1))
                        .mediaIdx(List.of(2))
                        .createAt(plus2min)
                        .build();

                var e3 = ErrorUploadRequestDto.builder()
                        .comment("스크롤 시 프레임 드랍이 발생합니다.")
                        .durations(List.of(-1))
                        .mediaIdx(List.of(3))
                        .createAt(plus3min)
                        .build();

                var e4 = ErrorUploadRequestDto.builder()
                        .comment("안되는데요?")
                        .mediaIdx(List.of(4)) // 공통 파일 인덱스
                        .durations(List.of(-1))
                        .createAt(plus1min)
                        .build();

                var e5 = ErrorUploadRequestDto.builder()
                        .comment("뱃치 사이즈가 이상합니다.")
                        .mediaIdx(List.of(0))
                        .durations(List.of(-1))
                        .createAt(plus2min)
                        .build();

                var e6 = ErrorUploadRequestDto.builder()
                        .comment("휠을 내릴 시 조금 이상이 발생합니다.")
                        .mediaIdx(List.of(5))
                        .createAt(plus3min)
                        .durations(List.of(-1))
                        .build();

                // 3️⃣ ReportUploadRequestDto 구성 (JSON)
                var reportReqDto = ReportUploadRequestDto.builder()
                        .secretKey(ann.getTestSecretKey())
                        .overallReview("전반적으로 양호하나 일부 화면에서 안정성/렌더링 이슈가 관찰됩니다.")
                        .evaluationScore(83)
                        .errors(List.of(e1, e2, e3,e4,e5,e6))
                        .build();

                // 4️⃣ service 호출 (매핑 + 저장 자동 처리)
                Report report = reportService.saveFromRequest(reportReqDto , reporter.getUserId(), commonMedia , true);
//                aiService.ReportAiSummarySave(report, "{\n" +
//                        "  \"byIndex\": {\n" +
//                        "    \"0\": { \"summary\": \"버튼 클릭 시 앱이 종료됩니다.\", \"severity\": \"high\" },\n" +
//                        "    \"1\": { \"summary\": \"상세 페이지 이미지가 깨져 보입니다.\", \"severity\": \"critical\" },\n" +
//                        "    \"2\": { \"summary\": \"스크롤 시 프레임 드랍이 발생합니다.\", \"severity\": \"high\" },\n" + // ✅ 콤마 추가
//                        "    \"3\": { \"summary\": \"안되는데요?\", \"severity\": \"high\" },\n" +
//                        "    \"4\": { \"summary\": \"뱃치 사이즈가 이상합니다.\", \"severity\": \"critical\" },\n" +
//                        "    \"5\": { \"summary\": \"휠을 내릴 시 조금 이상이 발생합니다.\", \"severity\": \"high\" }\n" +
//                        "  }\n" +
//                        "}");
                log.info("✅ 리포트 저장 완료: annId={}, reporter={}", ann.getAnnouncementId(), ownerId);
                //ai 리포트 요약
                ann.getReports().add(report);
                ann.setReportAiSummaryCompleteDate(LocalDateTime.now());
                announcementRepositoy.save(ann);
                return;
            } catch (Exception ex) {
                log.error("❌ 리포트 저장 실패: annId={}, msg={}", ann.getAnnouncementId(), ex.getMessage(), ex);
            }
        }
    }


    private List<MultipartFile> loadMediaFiles(String dir) {
        List<MultipartFile> result = new ArrayList<>();
        try {
            var base = java.nio.file.Paths.get(dir);
            if (!java.nio.file.Files.exists(base)) {
                log.warn("미디어 디렉토리가 없습니다: {}", dir);
                return result;
            }

            try (var stream = java.nio.file.Files.list(base)) {
                stream.filter(java.nio.file.Files::isRegularFile)
                        .filter(p -> isSupportedMedia(p.getFileName().toString()))
                        .sorted()
                        .forEach(p -> {
                            try {
                                String contentType = probeContentTypeByExt(p.getFileName().toString());
                                result.add(new FileToMultipart(p.toFile(), contentType));
                            } catch (Exception ex) {
                                log.warn("파일 변환 실패: {} - {}", p, ex.getMessage());
                            }
                        });
            }
        } catch (Exception e) {
            log.warn("미디어 로딩 실패: {} - {}", dir, e.getMessage());
        }
        return result;
    }

    private boolean isSupportedMedia(String name) {
        String lower = name.toLowerCase();
        return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".gif")
                || lower.endsWith(".mp4") || lower.endsWith(".mov") || lower.endsWith(".webm") || lower.endsWith(".m4v");
    }

    private void ensureApplied(String userId, Long announcementId) {
        try {
            announcementService.applyToAnnouncement(userId, announcementId);
            //em.flush();
            log.info("ℹ️ 신청 자동 처리: userId={}, annId={}", userId, announcementId);
        } catch (Exception e) {
            log.debug("신청 스킵(이미 신청/불가 등): userId={}, annId={}, msg={}", userId, announcementId, e.getMessage());
        }
    }

    private String probeContentTypeByExt(String name) {
        String lower = name.toLowerCase();
        if (lower.endsWith(".png"))  return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif"))  return "image/gif";
        if (lower.endsWith(".mp4"))  return "video/mp4";
        if (lower.endsWith(".mov"))  return "video/quicktime";
        if (lower.endsWith(".webm")) return "video/webm";
        if (lower.endsWith(".m4v"))  return "video/x-m4v";
        return "application/octet-stream";
    }


    private MultipartFile loadDefaultImage(ClassPathResource resource) throws IOException {
        try (var is = resource.getInputStream()) {
            // 1️⃣ 임시 파일 생성 (리눅스에서도 /tmp는 항상 쓰기 가능)
            var tmp = java.nio.file.Files.createTempFile("default-", ".png");
            java.nio.file.Files.copy(is, tmp, java.nio.file.StandardCopyOption.REPLACE_EXISTING);

            // 2️⃣ 기존 FileToMultipart 재사용
            return new FileToMultipart(tmp.toFile(), "image/png");
        }
    }


    private List<MultipartFile> loadMediaFilesFromClasspath(String pattern) {
        List<MultipartFile> result = new ArrayList<>();
        try {
            var resolver = new org.springframework.core.io.support.PathMatchingResourcePatternResolver();
            var resources = resolver.getResources(pattern);
            java.util.Arrays.sort(resources, java.util.Comparator.comparing(r -> r.getFilename()));
            for (var r : resources) {
                try (var is = r.getInputStream()) {
                    var tmp = java.nio.file.Files.createTempFile("media-", "-" + r.getFilename());
                    java.nio.file.Files.copy(is, tmp, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                    result.add(new FileToMultipart(tmp.toFile(), probeContentTypeByExt(r.getFilename())));
                }
            }
        } catch (IOException e) {
            log.warn("Classpath 미디어 로딩 실패: {}", e.getMessage());
        }
        return result;
    }

    private Path resolveLocalMediaDir() {
        // 현재 워킹 디렉토리
        Path wd = java.nio.file.Paths.get("").toAbsolutePath();

        // 보통은 프로젝트 루트에서 실행되므로 아래가 바로 맞음
        Path candidate = wd.resolve(REPORT_MEDIA_DIR).normalize();

        if (java.nio.file.Files.exists(candidate)) {
            return candidate;
        }

        // (옵션) 폴더가 없다면 "module/.." 같은 상위 디렉토리도 탐색
        // IDE가 모듈 디렉토리를 WD로 잡았을 때 대비
        Path up1 = wd.getParent() != null ? wd.getParent().resolve(REPORT_MEDIA_DIR).normalize() : null;
        if (up1 != null && java.nio.file.Files.exists(up1)) {
            return up1;
        }

        // 그래도 없으면 그냥 candidate 반환 (에러 로그에서 경로 확인용)
        return candidate;
    }

    private void announcementSummarySave() {
        for (var a : announcements) {
            aiService.reportAllSummary(a.getAnnouncementId());
            return;
        }
    }

}
