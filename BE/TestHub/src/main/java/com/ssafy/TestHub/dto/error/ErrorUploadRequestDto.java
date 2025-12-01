package com.ssafy.TestHub.dto.error;

import com.ssafy.TestHub.domain.Media;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.cglib.core.Local;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ErrorUploadRequestDto {
    private String comment; // 코멘트
    private LocalDateTime createAt;
    private List<Integer> mediaIdx;
    private List<Integer> durations;
}
