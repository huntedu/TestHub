package com.ssafy.TestHub.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonMappingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.ssafy.TestHub.dto.announcement.AnnouncementUploadRequestDto;
import com.ssafy.TestHub.dto.error.ErrorUploadDto;
import com.ssafy.TestHub.dto.error.ErrorUploadRequestDto;
import com.ssafy.TestHub.dto.report.ReportUploadDto;
import com.ssafy.TestHub.dto.report.ReportUploadRequestDto;
import com.ssafy.TestHub.error.CustomImageException;
import com.ssafy.TestHub.error.CustomVideoException;
import com.ssafy.TestHub.security.CustomUserDetails;
import com.ssafy.TestHub.service.ReportService;
import com.ssafy.TestHub.util.JsonUtil;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.persistence.NoResultException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/auth/report")
@RequiredArgsConstructor
@Slf4j
public class ReportController {

    private final ReportService reportService;


    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadReport(
            @RequestPart("payload") String reportJson,                // JSON
            @RequestPart(name="files", required=false) List<MultipartFile> files, // 전체 파일 꾸러미
            @AuthenticationPrincipal CustomUserDetails user
    ){
        try{
            // 1️⃣ ObjectMapper로 JSON 파싱
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule()); // LocalDateTime 대응
            mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

            // 2️⃣ JSON 문자열 → DTO 변환
            ReportUploadRequestDto dto = mapper.readValue(reportJson, ReportUploadRequestDto.class);
            reportService.saveFromRequest(dto , user.getUsername() , files,false);
            return ResponseEntity.ok().build();
        }catch (NoSuchElementException e){
            log.warn(e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(400).body(e.getMessage());
        }catch (CustomImageException | CustomVideoException | JsonProcessingException e){
            log.warn(e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(e.getMessage());
        }catch (HttpClientErrorException e){
            e.printStackTrace();
            log.error("Http 전송 에러 : {}",e.getMessage());
            log.error("추정값 : GMS 에러 확인");
            return ResponseEntity.status(500).build();
        }catch (NoResultException e){
            log.error("NoResultException 에러 : {}",e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(e.getMessage());
        }catch (IllegalArgumentException e){
            log.error("유효하지 않은 시크릿 키 에러 : {}",e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(400).body(e.getMessage());
        }
    }



    @GetMapping("/{reportId}")
    public ResponseEntity<?> getReport(
            @PathVariable Long reportId){
        try{
            var response = reportService.getReport(reportId);
            return ResponseEntity.ok().body(response);
        }catch (NoSuchElementException e){
            log.error(e.getMessage());
            return ResponseEntity.status(400).body(e.getMessage());
        }
    }

}
