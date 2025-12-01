package com.ssafy.TestHub.service;

import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.dto.VideoUploadDto;
import com.ssafy.TestHub.error.CustomVideoException;
import com.ssafy.TestHub.repository.VideoRepository;
import com.ssafy.TestHub.util.VideoUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class VideoService {

    private final VideoUtil videoUtil;
    private final VideoRepository videoRepository;

    @Transactional
    public Video videoSave(MultipartFile video){
        // 1️⃣ 파일 비었는지 체크
        if (video == null || video.isEmpty()) {
            throw new IllegalArgumentException("업로드할 비디오 파일이 비어 있습니다.");
        }

        Video v = videoUtil.videoSave(video,"test");
        videoRepository.save(v);

        return v;
    }

    @Transactional
    public Video videoSave(MultipartFile video, MultipartFile beforeVideo){
        // 1️⃣ 파일 비었는지 체크
        if (video == null || video.isEmpty()) {
            throw new IllegalArgumentException("업로드할 비디오 파일이 비어 있습니다.");
        }

        Video v = videoUtil.videoSave(video, beforeVideo);
        videoRepository.save(v);

        return v;
    }

}
