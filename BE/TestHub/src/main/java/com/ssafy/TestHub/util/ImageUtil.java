package com.ssafy.TestHub.util;

import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.domain.Image;
import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.error.CustomImageException;
import com.ssafy.TestHub.error.CustomVideoException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
@Component
public class ImageUtil {

    @Value("${app.upload.img.root-path}")
    public String uploadRootPath;
    @Value("${app.upload.user.profile.img.root-path}")
    public String uploadUserProfileImagePath;
    private String userHome = System.getProperty("user.home");

    /*
        이미지 저장
     */
    public Image imageSave(MultipartFile image , String folderName) {
        try {
            LocalDateTime now = LocalDateTime.now();
            //String folderName = now.format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));

            // 업로드 루트 경로 (user.home/uploads/videos)
            String userHome = System.getProperty("user.home");
            Path rootPath = Paths.get(userHome, uploadRootPath);

            // 저장 폴더 (예: user.home/uploads/videos/20251017_174523)
            Path baseDir = rootPath.resolve(folderName);
            Files.createDirectories(baseDir);

            // 파일명 처리
            String originalName = image.getOriginalFilename();
            String ext = "";
            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf("."));
            }

            String safeName = UUID.randomUUID().toString();
            String fileName = safeName + ext;
            Path filePath = baseDir.resolve(fileName);

            // 파일 저장
            Files.copy(image.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // ✅ 루트 경로 기준 상대경로 (폴더명 + 파일명 포함)
            String relativePath = rootPath.relativize(filePath).toString().replace("\\", "/");

            Image v = Image.builder()
                    .originalFileName(originalName)
                    .fileUrl(relativePath)   // 예: 20251017_174523/uuid.mp4
                    .fileSize(image.getSize())
                    .createdAt(now)
                    .build();

            log.info("✅ 이미지 저장 완료: {}", filePath.toAbsolutePath());

            return v;

        } catch (IOException e) {
            log.error("❌ 이미지 저장 실패: {}", e.getMessage());
            throw new CustomImageException("이미지 저장 중 오류 발생");
        }
    }

    public String userProfileImageSave(MultipartFile image, String userId) {
        try {
            Path rootPath = Paths.get(userHome, uploadUserProfileImagePath);

            Path baseDir = rootPath.resolve(userId);
            Files.createDirectories(baseDir);

            // 파일명 처리
            String originalName = image.getOriginalFilename();
            String ext = "";
            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf("."));
            }
            LocalDateTime now = LocalDateTime.now();

            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmssSSS");

            String formattedNow = now.format(formatter);

            String fileName = "profileImg_" + formattedNow + ".png";
            Path filePath = baseDir.resolve(fileName);

            // 파일 저장
            Files.copy(image.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // ✅ 루트 경로 기준 상대경로 (폴더명 + 파일명 포함)

            return rootPath.relativize(filePath).toString().replace("\\", "/");

        } catch (IOException e) {
            log.error("❌ 이미지 저장 실패: {}", e.getMessage());
            throw new CustomApiException(ErrorCode.IMAGE_SAVE_FAIL);
        }
    }

    public void ImageDelete(Image image){
        Path filePath = null;

        try {
            if (image == null || image.getFileUrl() == null){
                log.info("[IMAGE DELETE] 파일 없음 → 스킵: " + filePath);
                return;
            }

            String userHome = System.getProperty("user.home");  // ex) /home/ubuntu, C:\Users\kim

            Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();

            filePath = Path.of(rootPath.toString(), image.getFileUrl()).normalize();

            // 파일 존재 여부 확인
            if (!Files.exists(filePath)) {
                log.info("[IMAGE DELETE] 파일 없음 → 스킵: " + filePath);
                return;
            }

            // 파일 삭제
            Files.delete(filePath);
            log.info("[IMAGE DELETE] 성공: " + filePath);
        }catch (IOException e) {
            log.info("[IMAGE DELETE] 실패: " + filePath);
        }
    }

}
