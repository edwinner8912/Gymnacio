package com.co.gymnacio.repository;

import com.co.gymnacio.entity.RoutineDay;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RoutineDayRepository extends JpaRepository<RoutineDay, Long> {
    Optional<RoutineDay> findByDayNumber(Integer dayNumber);
}