package com.co.gymnacio.service;

import com.co.gymnacio.dto.WorkoutLogRequest;
import com.co.gymnacio.dto.WorkoutLogResponse;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.entity.WorkoutLog;
import com.co.gymnacio.repository.MachineRepository;
import com.co.gymnacio.repository.WorkoutLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class WorkoutLogService {

    private final WorkoutLogRepository workoutLogRepository;
    private final MachineRepository machineRepository;

    @Transactional
    public WorkoutLogResponse create(WorkoutLogRequest request) {
        if (request.machineId() == null) {
            throw new IllegalArgumentException("Debes indicar la máquina");
        }
        if (request.weightKg() == null || request.weightKg() < 0) {
            throw new IllegalArgumentException("Peso de la serie inválido");
        }
        if (request.repsCompleted() == null || request.repsCompleted() < 0) {
            throw new IllegalArgumentException("Repeticiones inválidas");
        }
        Machine machine = machineRepository.findById(request.machineId())
                .orElseThrow(() -> new NotFoundException("Máquina no encontrada con id: " + request.machineId()));

        WorkoutLog log = WorkoutLog.builder()
                .workoutDate(request.workoutDate() != null ? request.workoutDate() : LocalDate.now())
                .machine(machine)
                .setNumber(request.setNumber() != null ? request.setNumber() : 1)
                .weightKg(request.weightKg())
                .repsCompleted(request.repsCompleted())
                .bodyWeightKg(request.bodyWeightKg())
                .notes(request.notes())
                .build();

        WorkoutLog saved = workoutLogRepository.save(log);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Optional<WorkoutLogResponse> findLastByMachineId(Long machineId) {
        return workoutLogRepository
                .findTopByMachineIdOrderByWorkoutDateDescSetNumberDesc(machineId)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<WorkoutLogResponse> findByDate(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        return workoutLogRepository.findByWorkoutDateOrderByIdAsc(targetDate)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WorkoutLogResponse> findHistoryByMachine(Long machineId) {
        return workoutLogRepository.findTop50ByMachineIdOrderByWorkoutDateDescSetNumberAsc(machineId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /** Series de la sesión anterior (la fecha más reciente antes de "before") en esa máquina. */
    @Transactional(readOnly = true)
    public List<WorkoutLogResponse> findPreviousSession(Long machineId, LocalDate before) {
        LocalDate limit = before != null ? before : LocalDate.now();
        return workoutLogRepository
                .findTopByMachineIdAndWorkoutDateBeforeOrderByWorkoutDateDescWeightKgDesc(machineId, limit)
                .map(last -> workoutLogRepository
                        .findByMachineIdAndWorkoutDateOrderBySetNumberAsc(machineId, last.getWorkoutDate())
                        .stream().map(this::toResponse).toList())
                .orElse(List.of());
    }

    /** Para deshacer una serie mal registrada. */
    @Transactional
    public void delete(Long id) {
        if (!workoutLogRepository.existsById(id)) {
            throw new NotFoundException("Registro no encontrado: " + id);
        }
        workoutLogRepository.deleteById(id);
    }

    private WorkoutLogResponse toResponse(WorkoutLog log) {
        return new WorkoutLogResponse(
                log.getId(),
                log.getWorkoutDate(),
                log.getMachine().getId(),
                log.getMachine().getName(),
                log.getSetNumber(),
                log.getWeightKg(),
                log.getRepsCompleted(),
                log.getBodyWeightKg(),
                log.getNotes()
        );
    }
}
