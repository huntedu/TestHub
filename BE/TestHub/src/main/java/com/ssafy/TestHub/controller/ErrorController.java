package com.ssafy.TestHub.controller;

import com.ssafy.TestHub.service.ErrorService;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;


import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/auth/error")
@RequiredArgsConstructor
@Slf4j
public class ErrorController {

    private final ErrorService errorService;

    @GetMapping("/page/{page}")
    public ResponseEntity<?> getErrorByReportId(@PathVariable int page, @RequestParam Long reportId){
        try {
            var response = errorService.findErrorByPage(page , reportId);
            return ResponseEntity.ok().body(response);
        }catch (NoSuchElementException e){
            log.error(e.getMessage());
            return ResponseEntity.status(400).build();
        }catch (EntityNotFoundException e ){
            log.error(e.getMessage());
            return ResponseEntity.status(404).build();
        }
    }

    @GetMapping("/{errorId}")
    public ResponseEntity<?> getError(@PathVariable Long errorId){
        try {
            var response = errorService.findErrorByError(errorId);
            return ResponseEntity.ok().body(response);
        }catch (NoSuchElementException e ){
            log.error(e.getMessage());
            return ResponseEntity.status(404).build();
        }
    }

    @DeleteMapping("/{errorId}")
    public ResponseEntity<?> deleteError(@PathVariable Long errorId){
        errorService.deleteError(errorId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/errors")
    public ResponseEntity<Void> deleteErrors(@RequestBody List<Long> errorIds) {
        errorService.deleteErrors(errorIds);
        return ResponseEntity.ok().build(); // 200
    }
}