package com.co.gymnacio.controller;

import com.co.gymnacio.entity.WorkoutSession;
import com.co.gymnacio.service.WorkoutSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class WorkoutSessionController {

    private final WorkoutSessionService sessionService;

    @PostMapping("/start")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutSession start(@RequestParam(required = false) Integer dayNumber) {
        return sessionService.startSession(dayNumber);
    }

    @GetMapping("/active")
    public ResponseEntity<WorkoutSession> active() {
        return sessionService.findActive().map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/next-day")
    public Map<String, Integer> nextDay() {
        return Map.of("dayNumber", sessionService.nextDayNumber());
    }

    @GetMapping
    public List<WorkoutSession> recent() {
        return sessionService.recent();
    }

    @PostMapping("/{id}/finish")
    public WorkoutSession finish(
            @PathVariable Long id,
            @RequestParam(required = false) Double bodyWeightKg,
            @RequestParam(required = false) String notes
    ) {
        return sessionService.finishSession(id, bodyWeightKg, notes);
    }
}
