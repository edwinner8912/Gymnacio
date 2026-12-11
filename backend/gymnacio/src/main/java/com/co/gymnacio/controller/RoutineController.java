package com.co.gymnacio.controller;

import com.co.gymnacio.dto.RoutineDtos.*;
import com.co.gymnacio.service.RoutineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/routines")
@RequiredArgsConstructor
public class RoutineController {

    private final RoutineService routineService;

    @GetMapping
    public List<RoutineDayResponse> list() {
        return routineService.findAll();
    }

    @GetMapping("/{dayNumber}")
    public RoutineDayResponse get(@PathVariable Integer dayNumber) {
        return routineService.findByDayNumber(dayNumber);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDayResponse saveDay(@RequestBody RoutineDayRequest request) {
        return routineService.saveDay(request);
    }

    @DeleteMapping("/{dayNumber}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDay(@PathVariable Integer dayNumber) {
        routineService.deleteDay(dayNumber);
    }

    @PostMapping("/{dayNumber}/exercises")
    @ResponseStatus(HttpStatus.CREATED)
    public RoutineDayResponse addExercise(@PathVariable Integer dayNumber,
                                          @RequestBody RoutineExerciseRequest request) {
        return routineService.addExercise(dayNumber, request);
    }

    @PutMapping("/{dayNumber}/exercises/{exerciseId}")
    public RoutineDayResponse updateExercise(@PathVariable Integer dayNumber, @PathVariable Long exerciseId,
                                             @RequestBody RoutineExerciseRequest request) {
        return routineService.updateExercise(dayNumber, exerciseId, request);
    }

    @DeleteMapping("/{dayNumber}/exercises/{exerciseId}")
    public RoutineDayResponse removeExercise(@PathVariable Integer dayNumber, @PathVariable Long exerciseId) {
        return routineService.removeExercise(dayNumber, exerciseId);
    }
}
