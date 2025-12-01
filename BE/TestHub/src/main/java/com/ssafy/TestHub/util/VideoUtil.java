package com.ssafy.TestHub.util;

import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.domain.Image;
import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.error.CustomVideoException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class VideoUtil {

    @Value("${app.upload.root-path}")
    public String uploadRootPath;

    @Value("${media.ffprobe.path}")
    public String ffprobePath;

    @Value("${media.ffmpeg.path}")
    public String ffmpegPath;

    @Value("${media.video.maxDuration}")
    public int maxDuration;

    private final EnvironmentVariableConfig evConf;

    private boolean runFfmpeg(String[] cmd) {
        // (기존 코드와 동일)
        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.redirectErrorStream(true);
        try {
            Process p = pb.start();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(p.getInputStream()))) {
                String line;
                while ((line = br.readLine()) != null) {
                    // log.debug("ffmpeg: " + line); // 디버깅 시 주석 해제
                }
            }
            int code = p.waitFor();
            if (code != 0) {
                log.warn("ffmpeg command failed with exit code {}: {}", code, String.join(" ", cmd));
            }
            return code == 0;
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            log.error("ffmpeg execution error: {}", e.getMessage());
            return false;
        }
    }

    private Path saveToTempFile(MultipartFile file) throws IOException {
        // 파일 확장자 유지 (예: .webm)
        String originalFilename = file.getOriginalFilename();
        String suffix = ".webm"; // 기본값
        if (originalFilename != null && originalFilename.contains(".")) {
            suffix = originalFilename.substring(originalFilename.lastIndexOf("."));
        }

        Path tempFile = Files.createTempFile("video_" + UUID.randomUUID().toString(), suffix);
        file.transferTo(tempFile);
        log.debug("Saved to temp file: {}", tempFile.toAbsolutePath());
        return tempFile;
    }

    private Path concatVideos(Path beforeVideoPath, Path currentVideoPath) throws IOException {
        Path outputPath = Files.createTempFile(UUID.randomUUID().toString(), ".webm");

        Path listFilePath = Files.createTempFile("ffmpeg_list_", ".txt");

        String listContent = "file '" + beforeVideoPath.toAbsolutePath().toString().replace("\\", "/") + "'\n" +
                "file '" + currentVideoPath.toAbsolutePath().toString().replace("\\", "/") + "'\n";

        Files.write(listFilePath, listContent.getBytes());

        String[] cmd = {
                ffmpegPath,
                "-y",
                "-f", "concat",         // ★ concat demuxer 사용
                "-safe", "0",
                "-i", listFilePath.toAbsolutePath().toString(),
                "-c", "copy",           // ★ 재인코딩 없이 스트림 복사
                "-loglevel", "error",
                outputPath.toAbsolutePath().toString()
        };

        log.debug("Attempting to concatenate videos...");
        if (runFfmpeg(cmd)) {
            log.debug("Concatenate successful: {}", outputPath.toAbsolutePath());
            return outputPath;
        } else {
            Files.deleteIfExists(outputPath);
            throw new CustomVideoException("Failed to concatenate videos.");
        }
    }

    private Path cutVideoFromEnd(Path inputPath, int duration) throws IOException {
        Path outputPath = Files.createTempFile("video_cut_", ".webm");

        // 기존 repairVideo의 3번째 시도 (재인코딩) 로직을 사용 (가장 안정적)
        String[] cmd = {
                ffmpegPath,
                "-y",
                "-sseof", "-" + duration,
                "-i", inputPath.toAbsolutePath().toString(),
                "-c", "copy",
                "-map", "0",
                "-reset_timestamps", "1",
                "-avoid_negative_ts", "make_zero",
                "-loglevel", "error",
                outputPath.toAbsolutePath().toString()
        };

        log.debug("Attempting to cut video from end...");
        if (runFfmpeg(cmd)) {
            log.debug("Cut successful: {}", outputPath.toAbsolutePath());
            return outputPath;
        } else {
            Files.deleteIfExists(outputPath);
            throw new CustomVideoException("Failed to cut video.");
        }
    }

    private Path cutVideoFromEnd(Path inputPath, int videoDuration, int maxDuration) throws IOException {
        Path outputPath = Files.createTempFile("video_cut_", ".webm");
        String startTime = String.valueOf(videoDuration - maxDuration);
        // 기존 repairVideo의 3번째 시도 (재인코딩) 로직을 사용 (가장 안정적)
        String[] cmd = {
                ffmpegPath,
                "-y",
                "-ss", startTime,
                "-i", inputPath.toAbsolutePath().toString(),
                "-c", "copy",
                "-t", String.valueOf(maxDuration+5),
                "-map", "0",
                "-reset_timestamps", "1",
                "-avoid_negative_ts", "make_zero",
                "-loglevel", "error",
                outputPath.toAbsolutePath().toString()
        };

        log.debug("Attempting to cut video from end...");
        if (runFfmpeg(cmd)) {
            log.debug("Cut successful: {}", outputPath.toAbsolutePath());
            return outputPath;
        } else {
            Files.deleteIfExists(outputPath);
            throw new CustomVideoException("Failed to cut video.");
        }
    }

    private Path toAbsoluteUnderRoot(String maybeRelative) {
        Path p = Paths.get(maybeRelative);
        if (p.isAbsolute()) return p.normalize();

        String userHome = System.getProperty("user.home"); // 컨테이너에선 보통 /root
        Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();
        return rootPath.resolve(maybeRelative).normalize();
    }

    public double getVideoDuration(String filePath) {
        Path abs = toAbsoluteUnderRoot(filePath);

        // 존재 확인 (로그로 바로 원인 파악)
        if (!Files.exists(abs)) {
            log.warn("ffprobe target not found: {}", abs);
            return -1.0;
        }

        ProcessBuilder pb = new ProcessBuilder(
                ffprobePath,                // 예: /usr/local/bin/ffprobe
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                abs.toString()
        );
        try {
            Process p = pb.start();

            String out = null;
            try (BufferedReader br = new BufferedReader(new InputStreamReader(p.getInputStream()))) {
                out = br.readLine();
            }

            StringBuilder err = new StringBuilder();
            try (BufferedReader er = new BufferedReader(new InputStreamReader(p.getErrorStream()))) {
                String line;
                while ((line = er.readLine()) != null) err.append(line).append('\n');
            }

            int exit = p.waitFor();
            if (exit != 0) {
                log.warn("ffprobe exit={} for {} | err={}", exit, abs, err.toString());
                return -1.0;
            }
            if (out == null || out.isBlank()) {
                log.warn("ffprobe empty output for {}", abs);
                return -1.0;
            }
            try {
                return Double.parseDouble(out.trim());
            } catch (NumberFormatException nfe) {
                log.warn("ffprobe parse error for {}: raw='{}'", abs, out);
                return -1.0;
            }
        } catch (Exception e) {
            log.warn("Failed to get video duration for {}: {}", abs, e.toString());
            return -1.0;
        }
    }

    private String fileSave(MultipartFile video,String folderName) {
        try {
            LocalDateTime now = LocalDateTime.now();
            //String folderName = now.format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));

            String userHome = System.getProperty("user.home");
            Path rootPath = Paths.get(userHome, uploadRootPath);
            Path baseDir = rootPath.resolve(folderName);
            Files.createDirectories(baseDir);

            // 파일명 처리
            String originalName = video.getOriginalFilename();
            String ext = "";
            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf("."));
            }


            String safeName = UUID.randomUUID().toString();
            String fileName = safeName + ext;
            Path filePath = baseDir.resolve(fileName);
            // 파일 저장
            Files.copy(video.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // ✅ 루트 경로 기준 상대경로 (폴더명 + 파일명 포함)
            return (rootPath.relativize(filePath).toString().replace("\\", "/"));

        } catch (IOException e) {
            log.error("❌ 비디오 저장 실패: {}", e.getMessage());
            throw new CustomVideoException("비디오 저장 중 오류 발생");
        }
    }

    public Video videoSave(MultipartFile video, MultipartFile beforeVideo) {
        Path tempVideoPath = null;
        Path tempBeforeVideoPath = null;
        Path tempCombinedPath = null;
        Path finalCutPath = null;
        Path finalStoragePath = null;

        try {
            tempVideoPath = saveToTempFile(video);
            tempBeforeVideoPath = saveToTempFile(beforeVideo);
            tempCombinedPath = concatVideos(tempBeforeVideoPath, tempVideoPath);
            Path inputForCutting = tempCombinedPath;
            finalCutPath = cutVideoFromEnd(inputForCutting, maxDuration);

            LocalDateTime now = LocalDateTime.now();
            String folderName = now.format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
            String userHome = System.getProperty("user.home");
            Path rootPath = Paths.get(userHome, uploadRootPath);
            Path baseDir = rootPath.resolve(folderName);
            Files.createDirectories(baseDir);

            String safeName = UUID.randomUUID().toString() + ".webm";
            finalStoragePath = baseDir.resolve(safeName);

            Files.move(finalCutPath, finalStoragePath, StandardCopyOption.REPLACE_EXISTING);

            // 5. Video 엔티티 생성
            double finalDuration = getVideoDuration(finalStoragePath.toAbsolutePath().toString());
            long finalSize = Files.size(finalStoragePath);
            String relativePath = rootPath.relativize(finalStoragePath).toString().replace("\\", "/");

            return Video.builder()
                    .originalFileName(video.getOriginalFilename()) // 대표 이름은 '현재' 영상 이름 사용
                    .fileUrl(relativePath)
                    .fileSize(finalSize)
                    .duration(finalDuration)
                    .build();

        } catch (IOException e) {
            log.error("❌ 비디오 저장/처리 실패: {}", e.getMessage());
            throw new CustomVideoException("비디오 처리 중 오류 발생");
        } finally {
            // 6. 모든 임시 파일 삭제 (리소스 정리)
            try {
                if (tempVideoPath != null) Files.deleteIfExists(tempVideoPath);
                if (tempBeforeVideoPath != null) Files.deleteIfExists(tempBeforeVideoPath);
                if (tempCombinedPath != null) Files.deleteIfExists(tempCombinedPath);
                if (finalCutPath != null) Files.deleteIfExists(finalCutPath); // move 실패 시 남을 수 있음
                log.debug("Temp files cleaned up.");
            } catch (IOException e) {
                log.warn("Failed to delete temp files: {}", e.getMessage());
            }
        }
    }

    public Video videoSave(MultipartFile video, String folderName) {
        String relativePath = fileSave(video , folderName);

        return Video.builder()
                .originalFileName(video.getOriginalFilename())
                .fileUrl(relativePath)   // 예: 20251017_174523/uuid.mp4
                .fileSize(video.getSize())
                .duration(getVideoDuration(relativePath))
                .build();
    }

    public Video videoSave(MultipartFile video, String folderName, int duration) {
        Path tempVideoPath = null;
        Path tempCutPath = null;
        Path finalStoragePath = null;
        String relativePath = null;

        try {
            // 1. 원본 비디오를 임시 파일로 저장
            tempVideoPath = saveToTempFile(video);

            // 2. 임시 파일을 duration만큼 끝에서부터 자르기
            //    cutVideoFromEnd는 잘린 파일의 (새로운) 임시 경로를 반환
            tempCutPath = cutVideoFromEnd(tempVideoPath, duration, maxDuration);

            // 3. 최종 저장 경로 계산
            String userHome = System.getProperty("user.home");
            Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();
            Path baseDir = rootPath.resolve(folderName);
            Files.createDirectories(baseDir); // 폴더 생성

            // 4. 파일명 결정 (cutVideoFromEnd가 .webm으로 저장하므로 확장자 고정)
            String safeName = UUID.randomUUID().toString() + ".webm";
            finalStoragePath = baseDir.resolve(safeName);

            // 5. 잘린 임시 파일(tempCutPath)을 최종 경로(finalStoragePath)로 이동
            Files.move(tempCutPath, finalStoragePath, StandardCopyOption.REPLACE_EXISTING);

            // 6. DB에 저장할 상대 경로 계산
            relativePath = rootPath.relativize(finalStoragePath).toString().replace("\\", "/");

            // 7. 최종 파일 정보 가져오기 (파일 크기, 영상 길이)
            long finalSize = Files.size(finalStoragePath);
            // getVideoDuration은 상대 경로를 받아도 내부에서 절대 경로로 변환함
            double finalDuration = getVideoDuration(relativePath);

            // 8. Video 엔티티 빌드
            return Video.builder()
                    .originalFileName(video.getOriginalFilename())
                    .fileUrl(relativePath)   // 예: folderName/uuid.webm
                    .fileSize(finalSize)
                    .duration(finalDuration)
                    .build();

        } catch (IOException e) {
            log.error("❌ 비디오 저장/자르기 실패: {}", e.getMessage());
            // 실패 시 최종 경로에 파일이 남지 않도록 시도
            if (finalStoragePath != null) {
                try { Files.deleteIfExists(finalStoragePath); } catch (IOException ignored) {}
            }
            throw new CustomVideoException("비디오 저장 및 처리 중 오류 발생");
        } finally {
            // 9. 임시 파일(원본, 잘린 파일) 정리
            try {
                if (tempVideoPath != null) Files.deleteIfExists(tempVideoPath);
                if (tempCutPath != null) Files.deleteIfExists(tempCutPath); // move 실패 시 남을 수 있음
                log.debug("Temp files for single-cut video cleaned up.");
            } catch (IOException e) {
                log.warn("Failed to delete temp files for single-cut video: {}", e.getMessage());
            }
        }
    }

    public void vedioDelete(Video video) {
        Path filePath = null;

        try {
            if (video == null || video.getFileUrl() == null) {
                log.info("[video DELETE] 파일 없음 → 스킵: " + filePath);
                return;
            }

            String userHome = System.getProperty("user.home");  // ex) /home/ubuntu, C:\Users\kim

            Path rootPath = Paths.get(userHome, uploadRootPath).toAbsolutePath().normalize();

            filePath = Path.of(rootPath.toString(), video.getFileUrl()).normalize();

            // 파일 존재 여부 확인
            if (!Files.exists(filePath)) {
                log.info("[video DELETE] 파일 없음 → 스킵: " + filePath);
                return;
            }

            // 파일 삭제
            Files.delete(filePath);
            log.info("[video DELETE] 성공: " + filePath);
        } catch (IOException e) {
            log.info("[video DELETE] 실패: " + filePath);
        }

    }

}
