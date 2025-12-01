package com.ssafy.TestHub.util;

import com.ssafy.TestHub.domain.Error;
import com.ssafy.TestHub.domain.Image;
import com.ssafy.TestHub.domain.Media;
import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.dto.error.ErrorResponseDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
public class ErrorUtil {


//    public ErrorResponseDto getErrorResponseDto(List<Error> errorList , int page) {
//        if(errorList.isEmpty()){
//            return null;
//        }
//
//        String imageUrl = null;
//        String videoUrl = null;
//
//        Error error = errorList.get(page);
//        for(Media m : error.getMedia()){
//            if (m instanceof Image) imageUrl = "/images/" +((Image) m).getFileUrl();
//            if (m instanceof Video) videoUrl = "/media/" +((Video) m).getFileUrl();
//        }
//
//        ErrorResponseDto errorResponse = ErrorResponseDto.builder()
//                .imageUrl(imageUrl)
//                .videoUrl(videoUrl)
//                .coment(error.getComment())
//                .build();
//        return errorResponse;
//    }

    public ErrorResponseDto getErrorResponseDto(Error error ) {
        if(error==null){
            return null;
        }

        String imageUrl = null;
        String videoUrl = null;

        for(Media m : error.getMedia()){
            if (m instanceof Image) imageUrl = "/images/" +((Image) m).getFileUrl();
            if (m instanceof Video) videoUrl = "/media/" +((Video) m).getFileUrl();
        }

        ErrorResponseDto errorResponse = ErrorResponseDto.builder()
                .errorId(error.getErrorId())
                .imageUrl(imageUrl)
                .videoUrl(videoUrl)
                .comment(error.getComment())
                .status(error.getStatus())
                .build();
        return errorResponse;
    }
}
