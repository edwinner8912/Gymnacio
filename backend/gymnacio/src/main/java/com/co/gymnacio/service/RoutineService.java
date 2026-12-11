package com.co.gymnacio.service;

import com.co.gymnacio.dto.RoutineDtos.*;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.entity.RoutineDay;
import com.co.gymnacio.entity.RoutineExercise;
import com.co.gymnacio.repository.MachineRepository;
import com.co.gymnacio.repository.RoutineDayRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoutineService {

    private final RoutineDayRepository routineDayRepository;
    private final MachineRepository machineRepository;

    @Transactional(readOnly = true)
    public List<RoutineDayResponse> findAll() {
        return routineDayRepository.findAll().stream()
                .sorted(Comparator.comparing(RoutineDay::getDayNumber))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RoutineDayResponse findByDayNumber(Integer dayNumber) {
        return toResponse(getDay(dayNumber));
    }

    /** Crea el día o actualiza su título/duración si ya existe. */
    @Transactional
    public RoutineDayResponse saveDay(RoutineDayRequest request) {
        if (request.dayNumber() == null || request.dayNumber() < 1) {
            throw new IllegalArgumentException("El número de día debe ser 1 o mayor");
        }
        if (request.title() == null || request.title().isBlank()) {
            throw new IllegalArgumentException("El título del día es obligatorio");
        }
        RoutineDay day = routineDayRepository.findByDayNumber(request.dayNumber())
                .orElseGet(() -> RoutineDay.builder().dayNumber(request.dayNumber()).build());
        day.setTitle(request.title().trim());
        if (request.estimatedMinutes() != null) {
            day.setEstimatedMinutes(request.estimatedMinutes());
        }
        return toResponse(routineDayRepository.save(day));
    }

    @Transactional
    public void deleteDay(Integer dayNumber) {
        routineDayRepository.delete(getDay(dayNumber));
    }

    @Transactional
    public RoutineDayResponse addExercise(Integer dayNumber, RoutineExerciseRequest request) {
        RoutineDay day = getDay(dayNumber);
        if (request.machineId() == null) {
            throw new IllegalArgumentException("Debes elegir una máquina");
        }
        Machine machine = machineRepository.findById(request.machineId())
                .orElseThrow(() -> new NotFoundException("Máquina no encontrada con id: " + request.machineId()));

        int nextOrder = day.getExercises().stream()
                .mapToInt(RoutineExercise::getSortOrder).max().orElse(0) + 1;

        RoutineExercise exercise = RoutineExercise.builder()
                .routineDay(day)
                .machine(machine)
                .sortOrder(request.sortOrder() != null ? request.sortOrder() : nextOrder)
                .targetSets(request.targetSets() != null ? request.targetSets() : 3)
                .repRange(request.repRange() != null && !request.repRange().isBlank() ? request.repRange() : "10-12")
                .build();
        day.getExercises().add(exercise);
        return toResponse(routineDayRepository.save(day));
    }

    @Transactional
    public RoutineDayResponse removeExercise(Integer dayNumber, Long exerciseId) {
        RoutineDay day = getDay(dayNumber);
        boolean removed = day.getExercises().removeIf(e -> e.getId().equals(exerciseId));
        if (!removed) {
            throw new NotFoundException("Ejercicio " + exerciseId + " no existe en el día " + dayNumber);
        }
        return toResponse(routineDayRepository.save(day));
    }

    private RoutineDay getDay(Integer dayNumber) {
        return routineDayRepository.findByDayNumber(dayNumber)
                .orElseThrow(() -> new NotFoundException("No existe rutina para el día " + dayNumber));
    }

    private RoutineDayResponse toResponse(RoutineDay day) {
        List<RoutineExerciseResponse> exercises = day.getExercises().stream()
                .sorted(Comparator.comparing(RoutineExercise::getSortOrder))
                .map(e -> new RoutineExerciseResponse(
                        e.getId(),
                        e.getSortOrder(),
                        e.getMachine().getId(),
                        e.getMachine().getName(),
                        e.getMachine().getMuscleGroup(),
                        e.getMachine().getAvailable(),
                        e.getMachine().getNotes(),
                        e.getTargetSets(),
                        e.getRepRange()))
                .toList();
        return new RoutineDayResponse(day.getId(), day.getDayNumber(), day.getTitle(),
                day.getEstimatedMinutes(), exercises);
    }
}
