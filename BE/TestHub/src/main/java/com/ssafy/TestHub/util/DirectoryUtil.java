package com.ssafy.TestHub.util;

import com.ssafy.TestHub.domain.Image;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;

@Slf4j
@Component
public class DirectoryUtil {

    @Value("${app.upload.img.root-path}")
    public String uploadImgRootPath;

    @Value("${app.upload.root-path}")
    public String uploadVideoRootPath;


    public void directoryCreate(String relativePath){
        directoryCreate(uploadImgRootPath,relativePath);
        directoryCreate(uploadVideoRootPath,relativePath);
    }

    public void directoryCreate(String uploadRootPath, String relativePath) {
        Path directoryPath = null;

        try {
            String userHome = System.getProperty("user.home");  // ex) /home/ubuntu, C:\Users\kim
            Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();
            directoryPath = Path.of(rootPath.toString(), relativePath).normalize();

            // 디렉토리 존재 여부 확인 후 없으면 생성
            if (!Files.exists(directoryPath)) {
                Files.createDirectories(directoryPath);
                log.info("[DIR CREATE] 폴더 생성: {}", directoryPath);
            } else {
                log.info("[DIR CREATE] 이미 존재: {}", directoryPath);
            }

        } catch (IOException e) {
            log.warn("[DIR CREATE] 실패: {}", directoryPath, e);
        }
    }


    public void directoryDelete(String relativePath){
        log.info("디렉터리 삭제");
        directoryDelete(uploadImgRootPath,relativePath);
        directoryDelete(uploadVideoRootPath,relativePath);
    }

    private void directoryDelete(String uploadRootPath,String relativePath) {
        Path directoryPath = null;

        try {
            String userHome = System.getProperty("user.home");  // ex) /home/ubuntu, C:\Users\kim
            Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();
            directoryPath = Path.of(rootPath.toString(), relativePath).normalize();

            // 경로 존재 여부 확인
            if (!Files.exists(directoryPath)) {
                log.info("[DIR DELETE] 폴더 없음 → 스킵: {}", directoryPath);
                return;
            }

            // 파일트리 순회하며 하위부터 삭제 (파일 → 디렉토리 순서)
            Files.walkFileTree(directoryPath, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    Files.delete(file);
                    log.info("[DIR DELETE] 파일 삭제: {}", file);
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult postVisitDirectory(Path dir, IOException exc) throws IOException {
                    Files.delete(dir);
                    log.info("[DIR DELETE] 폴더 삭제: {}", dir);
                    return FileVisitResult.CONTINUE;
                }
            });

            log.info("[DIR DELETE] 전체 삭제 완료: {}", directoryPath);

        } catch (IOException e) {
            log.warn("[DIR DELETE] 실패: {}", directoryPath, e);
        }
    }


}
