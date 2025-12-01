package com.ssafy.TestHub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.UUID;

@EnableJpaAuditing
@EnableScheduling
@SpringBootApplication
public class TestHubApplication {
	public static void main(String[] args) {
		SpringApplication.run(TestHubApplication.class, args);
	}
}

