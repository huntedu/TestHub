package com.ssafy.TestHub.config;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.TimeUnit;

@Configuration
@RequiredArgsConstructor
public class StaticResourceConfig implements WebMvcConfigurer {


    @Value("${app.upload.root-path}")
    private String uploadRootPath;          // 예: 일반 파일

    @Value("${app.upload.img.root-path}")
    private String uploadImageRootPath;     // 예: 이미지 전용

    @Value("${app.upload.user.profile.img.root-path}")
    private String uploadUserProfileImagePath;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 1) /media/**  → 파일 루트
        registry.addResourceHandler("/media/**")
                .addResourceLocations(toFileLocation(uploadRootPath))
                .setCacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic());

        // 2) /images/** → 이미지 루트
        registry.addResourceHandler("/images/**")
                .addResourceLocations(toFileLocation(uploadImageRootPath))
                .setCacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic());

        registry.addResourceHandler("/users/**")
                .addResourceLocations(toFileLocation(uploadUserProfileImagePath))
                .setCacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic());
    }

    /** 상대경로면 홈디렉터리 기준으로 절대경로화하고 "file:" 스킴으로 변환 */
    private String toFileLocation(String rawPath) {
        Path p = Paths.get(rawPath);
        if (!p.isAbsolute()) {
            p = Paths.get(System.getProperty("user.home")).resolve(p);
        }
        String uri = p.toAbsolutePath().toUri().toString(); // "file:/.../"
        return uri.endsWith("/") ? uri : uri + "/";
    }
}