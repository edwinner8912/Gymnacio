package com.co.gymnacio.dto;

import java.time.LocalDate;

public record WorkoutLogResponse(
        Long id,
        LocalDate workoutDate,
        Long machineId,
        String machineName,
        Integer setNumber,
        Double weightKg,
        Integer repsCompleted,
        Double bodyWeightKg,
        String notes
) {}