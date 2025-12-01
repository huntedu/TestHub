package com.ssafy.TestHub.service;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.SortBy;
import com.ssafy.TestHub.Enum.TestAnnounceState;
import com.ssafy.TestHub.domain.*;
import com.ssafy.TestHub.dto.announcement.*;
import com.ssafy.TestHub.repository.AnnouncementRepositoy;
import com.ssafy.TestHub.repository.ProjectRepository;
import com.ssafy.TestHub.repository.UserAndAnnouncementRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.util.DirectoryUtil;
import com.ssafy.TestHub.util.ImageUtil;
import com.ssafy.TestHub.util.JsonUtil;
import com.ssafy.TestHub.util.SecretkeyUtil;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.NoResultException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.URL;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AnnouncementService {

    private final AnnouncementRepositoy announcementRepository;
    private final ImageUtil imageUtil;
    private final ProjectRepository projectRepository;
    private final UserAndAnnouncementRepository userAndAnnouncementRepository;
    private final UserRepository userRepository;
    private final DirectoryUtil directoryUtil;
    private final SecretkeyUtil secretkeyUtil;
    private final AiService aiService;
    private final AnnouncementRepositoy announcementRepositoy;
    
    /*
        공고 저장
     */
    @Transactional
    public Announcement save(AnnouncementUploadRequestDto dto, MultipartFile img , String userId) {
        if (img == null || img.isEmpty()) {
            throw new IllegalArgumentException("업로드할 이미지 파일이 비어 있습니다.");
        }

        Project project = projectRepository.findById(dto.getProjectId())
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));

        //유저 확인
        userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("해당 개발자 유저가 존재하지 않습니다."));

        //relativePath
        String relativePath = project.getRelativeDirectory()+dto.getTitle()+"/";

        //이미지 저장 (ProjectTitle/AnnouncementTtitle)
        Image image = imageUtil.imageSave(img,relativePath);

        // 리스트 → JSON 문자열 (null/빈 처리 포함)
        String testGoalsJson = JsonUtil.toJsonArray(dto.getTestGoals());
        String testNoticesJson = JsonUtil.toJsonArray(dto.getTestNotices());
        
        //createAt 기본 보정 옵션
        LocalDateTime createdAt = LocalDateTime.now();

        Announcement announcement = Announcement.builder()
                .title(dto.getTitle())
                .userId(userId)
                .relativeDirectory(relativePath)
                .project(project)
                .representativeImageUrl(image.getFileUrl())
                .representativeImage(image)
                .description(dto.getDescription())
                .testGoal(testGoalsJson)
                .createdAt(createdAt)
                .testEndDate(dto.getTestEndDate())
                .recruitEndDate(dto.getRecruitEndDate())
                .testMaxApplicant(dto.getTestMaxApplicant())
                .testPayment(dto.getTestPayment())
                .testLink(extractHost(dto.getTestLink()))
                .testAnnounceState(TestAnnounceState.IN_PROGRESS)
                .announcementStatus(AnnouncementStatus.IN_PROGRESS)
                .testNotice(testNoticesJson)
                .build();

        //디렉터리 생성
        directoryUtil.directoryCreate(relativePath);
        // 저장
        var save = announcementRepository.save(announcement);

        //시크릿 키 생성 후 저장
        save.setTestSecretKey(secretkeyUtil.generateToken(save.getAnnouncementId()));
        // 수정
        return announcementRepository.save(save);
    }

    /*
        공고 전체 조회
        1) 최신순 , 오래된 순
        2) 모집중 , 마감 , 전체
     */
    public List<AnnouncementsResponseDto> findByFilter(AnnouncementsRequestDto dto) {
        // 정렬
        Sort sort = (dto.getSortBy() == SortBy.OLDEST)
                ? Sort.by("createdAt").ascending()
                : Sort.by("createdAt").descending();

        int page = Math.max(dto.getPage(), 0);
        int size = Math.min(Math.max(dto.getSize(), 1), 100);
        Pageable pageable = PageRequest.of(page, size, sort);

        Page<Announcement> pageResult;
        switch (dto.getFilter()) {                 // ✅ 상태기반 필터로 변경
            case IN_PROGRESS -> pageResult =
                    announcementRepository.findByAnnouncementStatus(AnnouncementStatus.IN_PROGRESS, pageable);
            case COMPLETED -> pageResult =
                    announcementRepository.findByAnnouncementStatus(AnnouncementStatus.COMPLETED, pageable);
            case ALL -> pageResult = announcementRepository.findAll(pageable);
            default -> pageResult = announcementRepository.findAll(pageable);
        }

        // 엔티티 → DTO 매핑
        return pageResult.getContent().stream()
                .map(a -> AnnouncementsResponseDto.builder()
                        .title(a.getTitle())
                        .announcement_id(a.getAnnouncementId())
                        .representativeImageUrl("/images/" + a.getRepresentativeImageUrl())
                        .announcementStatus(a.getAnnouncementStatus())
                        .description(a.getDescription())
                        .createdAt(a.getCreatedAt())
                        .recruitEndDate(a.getRecruitEndDate())
                        .testPayment(a.getTestPayment())
                        .testParticipants(a.getTestApplicant())
                        .testMaxApplicant(a.getTestMaxApplicant())
                        .build())
                .toList();
    }
    
    /*
        ID 기반 공고 조회
     */
    public AnnouncementResponseDto findAnnouncementById(Long announcementId) {
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("공고가 존재하지 않습니다."));


        // ✅ JSON 문자열 → List<String> 변환
        List<String> goals = JsonUtil.fromJsonArray(announcement.getTestGoal());
        List<String> notices = JsonUtil.fromJsonArray(announcement.getTestNotice());

        // ✅ Builder 패턴으로 DTO 변환
        return AnnouncementResponseDto.builder()
                .title(announcement.getTitle())
                .representativeURL("/images/"+announcement.getRepresentativeImageUrl())
                .announcementStatus(announcement.getAnnouncementStatus())
                .representativeOriginName(announcement.getRepresentativeImage().getOriginalFileName())
                .description(announcement.getDescription())
                .testGoals(goals)
                .testNotices(notices)
                .testLink(announcement.getTestLink())
                .testParticipants(announcement.getTestApplicant())
                .createdAt(announcement.getCreatedAt())
                .testEndDate(announcement.getTestEndDate())
                .recruitEndDate(announcement.getRecruitEndDate())
                .testMaxApplicant(announcement.getTestMaxApplicant())
                .testPayment(announcement.getTestPayment())
                .build();
    }

    /*
        공고 지원자 확인
     */
    public List<ApplicantsResponseDto> getApplicantsByAnnouncement(Long announcementId, String userId) {
        // 공고 정보 조회
        announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("해당 공고가 존재하지 않습니다."));

        //개발자 유저 ID
        userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("해당 개발자 유저가 존재하지 않습니다."));

        return userAndAnnouncementRepository.findApplicantsSummaryByAnnouncementId(announcementId );
    }
    
    /*
     해당 공고 지원하기
     */
    @Transactional
    public UserAndAnnouncement applyToAnnouncement(String userId, Long announcementId) {
        // 유저 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("해당 유저를 찾을 수 없습니다."));

        // 공고 조회
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new EntityNotFoundException("해당 공고를 찾을 수 없습니다."));

        //
        if (announcement.getUserId().equals(user.getUserId())) {
            throw new IllegalStateException("본인이 등록한 공고에는 신청할 수 없습니다.");
        }

        // 이미 신청했는지 확인 (중복 방지)
        boolean alreadyExists = userAndAnnouncementRepository
                .findByUser_UserIdAndAnnouncement_AnnouncementId(userId, announcementId)
                .isPresent();

        if (alreadyExists) {
            throw new IllegalStateException("이미 신청한 공고입니다.");
        }

        UserAndAnnouncement uAa = UserAndAnnouncement.builder()
                .user(user)
                .announcement(announcement)
                .testParticipationDate(LocalDateTime.now())
                .build();

        uAa.setAnnouncement(announcement);
        announcement.setTestApplicant(announcement.getTestApplicant()+1);
        //만약 현재 신청인원이 MAX가 되면 공고상태를 Complete로 변경
        if(announcement.getTestMaxApplicant() == announcement.getTestApplicant()){
            announcement.setAnnouncementStatus(AnnouncementStatus.COMPLETED);
        }

        return userAndAnnouncementRepository.save(uAa);
    }

    @Transactional
    public void closeAnnouncement(Long announcementId) {
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 공고입니다."));

        announcement.setAnnouncementStatus(AnnouncementStatus.COMPLETED);
        announcement.setTestMaxApplicant(announcement.getTestApplicant());
        announcement.setRecruitEndDate(LocalDateTime.now());

        //공고 카운트 측정 후 reportAllSummary 제작
        if(announcement.getTestMaxApplicant() == announcement.getReportCount()){
            announcement.setTestAnnounceState(TestAnnounceState.COMPLETED);
            aiService.reportAllSummary(announcement.getAnnouncementId());
            announcement.setReportAiSummaryCompleteDate(LocalDateTime.now());
        }
    }

    @Transactional
    public AnnouncementResponseDto changeAnnouncement(Long announcementId, AnnouncementChangeRequestDto requestDto, MultipartFile img) {
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 공고입니다."));

        if(img != null){
            imageUtil.ImageDelete(announcement.getRepresentativeImage());
            Image image = imageUtil.imageSave(img,announcement.getRelativeDirectory()+requestDto.getTitle()+"/");
            announcement.setRepresentativeImage(image);
            announcement.setRepresentativeImageUrl(image.getFileUrl());
        }

        // 문자열
        if (requestDto.getTitle() != null)
            announcement.setTitle(requestDto.getTitle());

        if (requestDto.getDescription() != null)
            announcement.setDescription(requestDto.getDescription());

        // 리스트 (비어 있는 리스트인지도 구분 가능)
        if (requestDto.getTestGoals() != null && !requestDto.getTestGoals().isEmpty())
            announcement.setTestGoal(JsonUtil.toJsonArray(requestDto.getTestGoals()));

        if (requestDto.getTestNotices() != null && !requestDto.getTestNotices().isEmpty())
            announcement.setTestNotice(JsonUtil.toJsonArray(requestDto.getTestNotices()));

        // 날짜
        if (requestDto.getTestEndDate() != null)
            announcement.setTestEndDate(requestDto.getTestEndDate());

        if (requestDto.getRecruitEndDate() != null)
            announcement.setRecruitEndDate(requestDto.getRecruitEndDate());

        // 숫자형
        if (requestDto.getTestMaxApplicant() != null) {
            int currentApplied = announcement.getTestApplicant();       // 현재 신청 인원
            int newMax = requestDto.getTestMaxApplicant();              // 변경하려는 최대 인원

            if (newMax < currentApplied) {
                // 이미 신청한 인원보다 적게 줄이려는 경우
                throw new IllegalStateException(
                        "이미 " + currentApplied + "명이 신청했기 때문에 최대 인원을 "
                                + newMax + "명으로 줄일 수 없습니다."
                );
            }

            announcement.setTestMaxApplicant(newMax);
        }

        if (requestDto.getTestPayment() != null)
            announcement.setTestPayment(requestDto.getTestPayment());

        // 링크
        if (requestDto.getTestLink() != null)
            announcement.setTestLink(requestDto.getTestLink());

        // 변경 내용 저장
        Announcement updated = announcementRepository.save(announcement);

        return AnnouncementResponseDto.builder()
                .title(updated.getTitle())
                .representativeURL("/images/"+updated.getRepresentativeImageUrl())
                .description(updated.getDescription())
                .testGoals(JsonUtil.fromJsonArray(updated.getTestGoal()))
                .testNotices(JsonUtil.fromJsonArray(updated.getTestNotice()))
                .createdAt(updated.getCreatedAt())
                .testEndDate(updated.getTestEndDate())
                .recruitEndDate(updated.getRecruitEndDate())
                .testLink(extractHost(updated.getTestLink()))
                .testMaxApplicant(updated.getTestMaxApplicant())
                .testPayment(updated.getTestPayment())
                .build();
    }

    @Transactional
    public void deleteAnnouncement(Long announcementId) {
        announcementRepository.deleteById(announcementId);
    }


    @Transactional
    public void updateRecruitCompleted() {
        LocalDateTime now = LocalDateTime.now(); // 필요하면 ZoneId 지정

        //해당하는 마감되는 공고들 조회
        List<Announcement> aList = announcementRepository.findNeedRecruitComplete(now);
        //해당하는 공고들의 마감인원을 현재 신청인원으로 변경 
        //공고들을 마감으로 변경
        for(var a: aList){
            a.setTestMaxApplicant(a.getTestApplicant());
            a.setAnnouncementStatus(AnnouncementStatus.COMPLETED);
            if(a.getTestMaxApplicant().equals(a.getReportCount())){
                a.setTestAnnounceState(TestAnnounceState.COMPLETED);
            }
        }
    }

    @Transactional
    public void updateTestCompleted() {
        LocalDateTime now = LocalDateTime.now();
        announcementRepository.updateTestStateToCompleted(now);

    }

    @Transactional
    public void summarizeCompletedWithoutSummary() {
        // 마감(Completed)인데 reportAllSummary 가 NULL 인 대상 조회
        List<Announcement> targets = announcementRepository.findCompletedWithoutReportSummary();
        if (targets.isEmpty()) return;

        for (Announcement a : targets) {
            try {
                aiService.reportAllSummary(a.getAnnouncementId());
            } catch (Exception e) {
                // 개별 항목 실패는 로그만 남기고 계속 진행
                log.error("[Scheduler] summary failed - announcementId={}", a.getAnnouncementId(), e);
            }
        }
    }

    public String extractHost(String url) {
        try {
            if (url == null) {
                log.error("URL이 null 입니다.");
                throw new NoResultException("URL이 null 입니다.");
            }

            url = url.trim();
            if (url.isEmpty()) {
                return url;
            }

            URI uri = new URI(url);

            // 호스트 파싱
            String host = uri.getHost();
            if (host == null) {
                log.error("호스트를 파싱할 수 없습니다. url={}", url);
                return url;
            }

            // ★ 포트 포함 처리 (포트가 있을 때만 추가)
            int port = uri.getPort();
            String hostWithPort = (port == -1) ? host : host + ":" + port;

            // ★ 스킴 + 호스트만 남기기
            String result = uri.getScheme() + "://" + hostWithPort;

            log.info("원본 URL: {}", url);
            log.info("최종 저장 URL(스킴+호스트): {}", result);
            return result;
        } catch (Exception e) {
            log.error("URL 파싱 실패: {}, error={}", url, e.getMessage());
            return url;
        }
    }

    public void valideAnnouncementUrl(String url) {
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("URL이 null 또는 빈 값입니다.");
        }

        try {
            URI uri = new URI(url.trim());

            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equals("http") || scheme.equals("https"))) {
                throw new IllegalArgumentException("HTTP/HTTPS 스킴이 필요합니다: " + url);
            }

            String host = uri.getHost();
            if (host == null || host.isBlank()) {
                throw new IllegalArgumentException("URL에 호스트가 없습니다: " + url);
            }

        } catch (Exception e) {
            throw new IllegalArgumentException("URL 형식이 잘못되었습니다: " + url);
        }
    }

    public int validateUrlConnection(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        int responseCode = connection.getResponseCode();
        return responseCode;
    }

    public boolean getDuplicateStatus(Long announcementId) {
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("공고가 존재하지 않습니다."));
        return announcement.isDuplicate_status();
    }

    // 🔹 duplicate 상태를 true 로 변경
    @Transactional
    public void markDuplicateTrue(Long announcementId) {
        Announcement announcement = announcementRepository.findById(announcementId)
                .orElseThrow(() -> new IllegalArgumentException("공고가 존재하지 않습니다."));
        announcement.setDuplicate_status(true);
    }
}