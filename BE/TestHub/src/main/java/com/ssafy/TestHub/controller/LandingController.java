package com.ssafy.TestHub.controller;

import com.ssafy.TestHub.service.LandingService;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/landing")
@RequiredArgsConstructor
@Slf4j
public class LandingController {

    private final LandingService landingService;

    @GetMapping("/overview")
    public ResponseEntity<?> landingOverview(){
        var response = landingService.getLandingOverview();
        return ResponseEntity.ok().body(response);
    }
}
