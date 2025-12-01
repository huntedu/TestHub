package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.EntityListener.ImageEntityListener;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
/*
 JPA 이벤트 리스너 기반으로 엔터티 삭제 시 해당 파일 삭제 (ImageEntityListener)
 */
@Entity
@NoArgsConstructor
@SuperBuilder
@DiscriminatorValue("IMAGE")
@EntityListeners(ImageEntityListener.class)
public class Image extends Media {

}
