package com.ssafy.TestHub.controller;

import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.SortBy;
import com.ssafy.TestHub.dto.project.*;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.service.AnnouncementService;
import com.ssafy.TestHub.service.ProjectService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/auth/project")
@RequiredArgsConstructor
@Slf4j
public class ProjectController {


    private final ProjectService projectService;
    /*
        프로젝트 저장
     */
    @PostMapping
    public ResponseEntity<?> projectSave(@RequestBody ProjectSaveRequestDto dto,
                @AuthenticationPrincipal CustomUserDetails user ){
        try {
            var save =projectService.save(dto , user.getUsername());
            var response =ProjectSaveResponseDto.builder()
                            .title(save.getTitle())
                            .projectId(save.getId())
                            .build();
            return ResponseEntity.ok().body(response);
        }catch (IllegalArgumentException e){
            return ResponseEntity.status(400).body(e.getMessage());
        }
    }

    @GetMapping("/user")
    public ResponseEntity<?> getprojects( @AuthenticationPrincipal CustomUserDetails user){
        try {
            return ResponseEntity.ok(projectService.findByProjectByUserId(user.getUsername()));
        }catch (NoSuchElementException e){
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    /*
       프로젝트 이름 변경
     */
    @PatchMapping("/{projectId}")
    public ResponseEntity<?> changeProject(
            @PathVariable Long projectId,
            @RequestBody ProjectChangeRequestDto requestDto,
            @AuthenticationPrincipal CustomUserDetails user){
        try{
            projectService.updateProject(projectId , requestDto , user.getUsername());
            return ResponseEntity.ok().build();
        }catch (NoSuchElementException e){
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    /*
        프로젝트 관련 공고 조회
     */
    @GetMapping("/{projectId}/announcement")
    public ResponseEntity<?> findAnnouncementByproject(@PathVariable Long projectId){
        try {
            return ResponseEntity.ok(projectService.findAnnouncementByproject(projectId));
        }catch (IllegalArgumentException e){
            log.error(e.getMessage());
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    /*
        프로젝트 관련 개요 조회
    */
    @GetMapping("/{projectId}/overview")
    public ResponseEntity<?> getProjectOverview(
            @PathVariable Long projectId) {
        try{
            return ResponseEntity.ok(projectService.getProjectOverview(projectId));
        }catch (IllegalArgumentException e){
            log.error(e.getMessage());
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }



    @DeleteMapping("/{projectId}")
    public ResponseEntity<?> projectDelete(@PathVariable Long projectId){
        projectService.delete(projectId);
        return ResponseEntity.ok().build();
    }

}
