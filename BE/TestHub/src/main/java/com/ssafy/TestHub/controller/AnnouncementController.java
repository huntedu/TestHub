package com.ssafy.TestHub.controller;


import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.TestHub.Enum.AnnouncementStatus;
import com.ssafy.TestHub.Enum.SortBy;
import com.ssafy.TestHub.dto.announcement.*;
import com.ssafy.TestHub.error.CustomVideoException;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.service.AnnouncementService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequiredArgsConstructor
@Slf4j
@RequestMapping("/api/auth/announcement")
public class AnnouncementController {

    private final AnnouncementService announcementService;

//    @GetMapping("/validate-url")
//    public ResponseEntity<?> announcementUrlValidate(@RequestParam("url")String url){
//        try{
//            announcementService.valideAnnouncementUrl(url);
//            return ResponseEntity.ok().build();
//        }catch (IllegalArgumentException e){
//            return ResponseEntity.status(400).body("잘못된 URL 입니다.");
//        }
//    }

    @GetMapping("/validate-url")
    public ResponseEntity<?> announcementUrlValidate(@RequestParam("url")String url){
        try{
            announcementService.validateUrlConnection(url);
            return ResponseEntity.ok().build();
        } catch (IOException e) {
            return ResponseEntity.status(400).body("잘못된 URL 입니다.");
        }
    }




    /*
        공고 저장
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> announcementSave(
            @RequestPart("announcement") String announcementJson,
            @RequestPart("representativeImage") MultipartFile img,
            @AuthenticationPrincipal CustomUserDetails user){
        try{
            ObjectMapper mapper = new ObjectMapper();
            //LocalDateTime를 직렬화 못함으로 인한 모듈 등록
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            AnnouncementUploadRequestDto dto = mapper.readValue(announcementJson, AnnouncementUploadRequestDto.class);
            announcementService.save(dto , img , user.getUsername());
            return ResponseEntity.ok().build();
        }catch (IllegalArgumentException e){
            log.error(e.getMessage());
            return ResponseEntity.status(404).body(e.getMessage());
        }catch (CustomVideoException e){
            log.error(e.getMessage());
            return ResponseEntity.status(500).body(e.getMessage());
        } catch (Exception e) {
            log.error(e.getMessage());
            //JSON 등의 파서 에러로 인한 Exception 전체 묶음
            return ResponseEntity.status(500).build();
        }
    }


    /*
        공고 변경
    */
    @PutMapping(value  = "/{announcementId}" , consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> changeAnnouncement(@PathVariable Long announcementId,
            @RequestPart("announcement") String announcementJson,
            @RequestPart(value = "representativeImage" , required = false) MultipartFile img){
        try{
            ObjectMapper mapper = new ObjectMapper();
            //LocalDateTime를 직렬화 못함으로 인한 모듈 등록
            mapper.registerModule(new JavaTimeModule());
            mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            AnnouncementChangeRequestDto dto = mapper.readValue(announcementJson, AnnouncementChangeRequestDto.class);

            var response =  announcementService.changeAnnouncement(announcementId , dto , img);
            return ResponseEntity.ok().body(response);
        }catch (IllegalArgumentException e){
            log.error("공고가 존재하지 않습니다 {}",announcementId);
            return ResponseEntity.status(404).body(e.getMessage());
        }
        catch (IllegalStateException e) {
            // 이미 신청 인원보다 작은 인원으로 수정하려고 한 경우 등
            log.error("공고 수정 비즈니스 예외: " + e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());

        }
        catch (Exception e) {
            log.error(e.getMessage());
            //JSON 등의 파서 에러로 인한 Exception 전체 묶음
            return ResponseEntity.status(500).build();
        }
    }


    /*
        공고 조회 (필터)
     */
    @GetMapping
    public ResponseEntity<List<AnnouncementsResponseDto>> getAnnouncements(@ModelAttribute AnnouncementsRequestDto dto) {
        List<AnnouncementsResponseDto> list = announcementService.findByFilter(dto);
        return ResponseEntity.ok(list);
    }
    
    /*
        공고 세부 조회
     */
    @GetMapping("/{announcementId}")
    public ResponseEntity<?> getAnnouncement(@PathVariable Long announcementId){
        try{
            var response =  announcementService.findAnnouncementById(announcementId);
            return ResponseEntity.ok().body(response);
        }catch (IllegalArgumentException e){
            log.error("공고가 존재하지 않습니다"+announcementId);
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    /*
        공고 신청하기
     */
    @GetMapping("/{announcementId}/apply")
    public ResponseEntity<?> applyAnnouncement(
            @PathVariable Long announcementId,
            @AuthenticationPrincipal CustomUserDetails user) {
        try {
            announcementService.applyToAnnouncement(user.getUsername(), announcementId);
            return ResponseEntity.ok().build();
        }catch (IllegalStateException e ){
            return ResponseEntity.status(400).body(e.getMessage());
        }
        catch (EntityNotFoundException e){
            log.error(e.getMessage());
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    /*
        해당 공고 지원자 확인
     */
    @GetMapping("/{announcementId}/applicants")
    public ResponseEntity<?> getApplicantsByAnnouncement(@PathVariable Long announcementId ,@AuthenticationPrincipal CustomUserDetails user ) {
        try{
            List<ApplicantsResponseDto> applicants = announcementService.getApplicantsByAnnouncement(announcementId , user.getUsername());
            return ResponseEntity.ok(applicants);
        }catch (IllegalArgumentException e){
            log.error(e.getMessage());
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }


    /*
        공고 마감
    */
    @PatchMapping("/{announcementId}/close")
    public ResponseEntity<?> closeAnnouncement(
            @PathVariable Long announcementId){
        try {
            announcementService.closeAnnouncement(announcementId);
            return ResponseEntity.ok().build();
        }catch (IllegalArgumentException e){
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }
    
    /*
        공고 삭제하기
     */
    @DeleteMapping("/{announcementId}")
    public ResponseEntity<?> deleteAnnouncement(
            @PathVariable Long announcementId){
        announcementService.deleteAnnouncement(announcementId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{announcementId}/duplicate")
    public ResponseEntity<?> getDuplicateStatus(@PathVariable Long announcementId) {
        try {
            boolean status = announcementService.getDuplicateStatus(announcementId);
            return ResponseEntity.ok(status);
        } catch (IllegalArgumentException e) {
            log.error(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    @PatchMapping("/{announcementId}/duplicate")
    public ResponseEntity<?> markDuplicateTrue(@PathVariable Long announcementId) {
        try {
            announcementService.markDuplicateTrue(announcementId);
            return ResponseEntity.ok().build();
        } catch (IllegalArgumentException e) {
            log.error(e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

}