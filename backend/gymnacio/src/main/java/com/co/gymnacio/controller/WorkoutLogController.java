package com.co.gymnacio.controller;

import com.co.gymnacio.dto.WorkoutLogRequest;
import com.co.gymnacio.dto.WorkoutLogResponse;
import com.co.gymnacio.service.WorkoutLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/workout-logs")
@RequiredArgsConstructor
public class WorkoutLogController {

    private final WorkoutLogService workoutLogService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutLogResponse create(@RequestBody WorkoutLogRequest request) {
        return workoutLogService.create(request);
    }

    @GetMapping("/last")
    public ResponseEntity<WorkoutLogResponse> lastByMachine(@RequestParam Long machineId) {
        return workoutLogService.findLastByMachineId(machineId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/history")
    public List<WorkoutLogResponse> historyByMachine(@RequestParam Long machineId) {
        return workoutLogService.findHistoryByMachine(machineId);
    }

    /** "Peso del día anterior": series de la última sesión antes de hoy (o antes de "before"). */
    @GetMapping("/previous")
    public List<WorkoutLogResponse> previousSession(@RequestParam Long machineId,
                                                    @RequestParam(required = false) LocalDate before) {
        return workoutLogService.findPreviousSession(machineId, before);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        workoutLogService.delete(id);
    }

    @GetMapping
    public List<WorkoutLogResponse> byDate(@RequestParam(required = false) LocalDate date) {
        return workoutLogService.findByDate(date);
    }
}
