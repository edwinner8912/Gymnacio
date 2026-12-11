package com.co.gymnacio.repository;

import com.co.gymnacio.entity.WorkoutLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface WorkoutLogRepository extends JpaRepository<WorkoutLog, Long> {
    Optional<WorkoutLog> findTopByMachineIdOrderByWorkoutDateDescSetNumberDesc(Long machineId);
    List<WorkoutLog> findByWorkoutDateOrderByIdAsc(LocalDate workoutDate);

    List<WorkoutLog> findTop50ByMachineIdOrderByWorkoutDateDescSetNumberAsc(Long machineId);

    // Sesión anterior: la fecha más reciente antes de "before" (y su serie más pesada)
    Optional<WorkoutLog> findTopByMachineIdAndWorkoutDateBeforeOrderByWorkoutDateDescWeightKgDesc(Long machineId, LocalDate before);

    List<WorkoutLog> findByMachineIdAndWorkoutDateOrderBySetNumberAsc(Long machineId, LocalDate workoutDate);
}
