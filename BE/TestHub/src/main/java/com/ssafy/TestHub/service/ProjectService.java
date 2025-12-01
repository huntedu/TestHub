package com.ssafy.TestHub.service;

import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.dto.announcement.AnnouncementByProjectResponseDto;
import com.ssafy.TestHub.dto.project.*;
import com.ssafy.TestHub.repository.ProjectRepository;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.util.DirectoryUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.extern.slf4j.Slf4j;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final DirectoryUtil directoryUtil;

    @Transactional
    public Project save(ProjectSaveRequestDto dto , String userId){
        if(dto.title==null){
            throw new IllegalArgumentException("프로젝트 이름은 필수 입력값입니다.");
        }

        User u = userRepository.findByUserId(userId)
                .orElseThrow(()->new NoSuchElementException("존재하지 않는 유저입니다."));

        String relativePath = dto.getTitle()+"/";

        Project p = Project.builder()
                .title(dto.getTitle())
                .relativeDirectory(relativePath)
                .user(u)
                .build();

        //디렉터리 경로 생성
        directoryUtil.directoryCreate(relativePath);
        return projectRepository.save(p);
    }
    
    /*
        프로젝트 관련 공고 조회
     */
    public List<AnnouncementByProjectResponseDto> findAnnouncementByproject(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));

        return projectRepository.findAnnouncementDtosByProjectId(projectId);
    }

    /*
        프로젝트 관련 개요 조회
     */
    public ProjectOverviewResponseDto getProjectOverview(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 프로젝트입니다."));

        return projectRepository
                .aggregateForOverviewUsingReportCount(projectId);
    }

    /*
        프로젝트 삭제
     */
    @Transactional
    public void delete(Long id) {
        projectRepository.deleteById(id);
    }


    public List<ProjectByUserResponseDto> findByProjectByUserId(String userId) {
        User u = userRepository.findByUserId(userId)
                    .orElseThrow(()->new NoSuchElementException("존재하지 않는 유저입니다."));

        List<Project> l = projectRepository.findByUser_UserId(userId);

        return l.stream()
                .map(p -> new ProjectByUserResponseDto(p.getTitle(),p.getId()))
                .toList();
    }

    @Transactional
    public void updateProject(Long prjectId, ProjectChangeRequestDto requestDto, String userId) {
        userRepository.findByUserId(userId)
                .orElseThrow(()->new NoSuchElementException("존재하지 않는 유저입니다."));

        Project p = projectRepository.findByUser_UserIdAndId(userId,prjectId)
                .orElseThrow(()->new NoSuchElementException("존재하지 않는 프로젝트입니다."));
        p.setTitle(requestDto.getTitle());
    }
}
