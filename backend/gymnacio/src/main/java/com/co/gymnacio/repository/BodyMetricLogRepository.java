package com.co.gymnacio.repository;

import com.co.gymnacio.entity.BodyMetricLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BodyMetricLogRepository extends JpaRepository<BodyMetricLog, Long> {
    List<BodyMetricLog> findAllByOrderByLogDateDesc();

    Optional<BodyMetricLog> findFirstByLogDateOrderByIdDesc(LocalDate logDate);
}
