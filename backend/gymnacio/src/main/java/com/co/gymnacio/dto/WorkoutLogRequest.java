package com.co.gymnacio.dto;

import java.time.LocalDate;

public record WorkoutLogRequest(
        LocalDate workoutDate,
        Long machineId,
        Integer setNumber,
        Double weightKg,
        Integer repsCompleted,
        Double bodyWeightKg,
        String notes
) {}