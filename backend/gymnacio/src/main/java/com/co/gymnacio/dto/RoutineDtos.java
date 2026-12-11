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

    public record RoutineExerciseRequest(
            Long machineId,
            Integer sortOrder,
            Integer targetSets,
            String repRange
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
            String repRange
    ) {}

    public record RoutineDayResponse(
            Long id,
            Integer dayNumber,
            String title,
            Integer estimatedMinutes,
            List<RoutineExerciseResponse> exercises
    ) {}
}
