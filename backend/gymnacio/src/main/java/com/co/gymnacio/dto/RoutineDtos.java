package com.co.gymnacio.dto;

import java.util.List;

/** DTOs de rutinas (agrupados para no llenar el paquete de archivos pequeños). */
public final class RoutineDtos {

    private RoutineDtos() {}

    public record RoutineDayRequest(
            Integer dayNumber,
            String title,
            Integer estimatedMinutes
    ) {}

    /** Para agregar o editar un ejercicio. Al editar, los campos null no se cambian. */
    public record RoutineExerciseRequest(
            Long machineId,
            Integer sortOrder,
            Integer targetSets,
            String repRange,
            Double targetWeightKg
    ) {}

    public record RoutineExerciseResponse(
            Long id,
            Integer sortOrder,
            Long machineId,
            String machineName,
            String muscleGroup,
            Boolean machineAvailable,
            String machineNotes,
            Integer targetSets,
            String repRange,
            Double targetWeightKg,
            Boolean machineHasPhoto,
            // Sesión anterior (antes de hoy) en esa máquina: serie más pesada
            java.time.LocalDate lastDate,
            Double lastWeightKg,
            Integer lastReps
    ) {}

    public record RoutineDayResponse(
            Long id,
            Integer dayNumber,
            String title,
            Integer estimatedMinutes,
            List<RoutineExerciseResponse> exercises
    ) {}
}
