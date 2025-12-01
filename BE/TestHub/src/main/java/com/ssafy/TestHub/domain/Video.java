package com.ssafy.TestHub.domain;

import com.ssafy.TestHub.EntityListener.ImageEntityListener;
import com.ssafy.TestHub.EntityListener.VedioEntityListner;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
@DiscriminatorValue("VIDEO")
@EntityListeners(VedioEntityListner.class)
public class Video extends Media {
    private double duration;

}

