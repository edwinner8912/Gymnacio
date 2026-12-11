package com.co.gymnacio.repository;

import com.co.gymnacio.entity.WorkoutSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {
    Optional<WorkoutSession> findTopByWorkoutDateOrderByIdDesc(LocalDate workoutDate);

    Optional<WorkoutSession> findFirstByFinishedAtIsNullOrderByIdDesc();

    Optional<WorkoutSession> findFirstByFinishedAtIsNotNullOrderByIdDesc();

    List<WorkoutSession> findTop30ByOrderByIdDesc();
}
