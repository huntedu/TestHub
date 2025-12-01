package com.ssafy.TestHub.controller;

import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.dto.ResponseVideoUploadDto;
import com.ssafy.TestHub.dto.VideoUploadDto;
import com.ssafy.TestHub.error.CustomVideoException;
import com.ssafy.TestHub.service.VideoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/auth/video")
@RequiredArgsConstructor
@Slf4j
public class VideoController {

    private final VideoService videoService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> save(@RequestPart("video") MultipartFile video, @RequestPart(value = "beforeVideo", required = false) MultipartFile beforeVideo) {
        try{
            if (beforeVideo==null)
                videoService.videoSave(video);
            else
                videoService.videoSave(video, beforeVideo);
            return ResponseEntity.ok().build();
        }catch (IllegalArgumentException e){
            return ResponseEntity.status(404).body(e.getMessage());
        }catch (CustomVideoException e){
            return ResponseEntity.status(500).body(e.getMessage());
        }
    }

}
