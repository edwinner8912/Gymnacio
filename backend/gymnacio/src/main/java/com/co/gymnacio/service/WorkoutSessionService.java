package com.co.gymnacio.service;

import com.co.gymnacio.dto.BodyMetricRequest;
import com.co.gymnacio.entity.WorkoutSession;
import com.co.gymnacio.repository.RoutineDayRepository;
import com.co.gymnacio.repository.WorkoutSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class WorkoutSessionService {

    private final WorkoutSessionRepository sessionRepository;
    private final RoutineDayRepository routineDayRepository;
    private final BodyMetricService bodyMetricService;

    /** "Empezar rutina": si ya hay una sesión abierta la reutiliza, si no crea una nueva. */
    @Transactional
    public WorkoutSession startSession(Integer dayNumber) {
        return sessionRepository.findFirstByFinishedAtIsNullOrderByIdDesc()
                .orElseGet(() -> sessionRepository.save(
                        WorkoutSession.builder()
                                .workoutDate(LocalDate.now())
                                .dayNumber(dayNumber != null ? dayNumber : nextDayNumber())
                                .startedAt(LocalDateTime.now())
                                .build()
                ));
    }

    @Transactional(readOnly = true)
    public Optional<WorkoutSession> findActive() {
        return sessionRepository.findFirstByFinishedAtIsNullOrderByIdDesc();
    }

    @Transactional(readOnly = true)
    public List<WorkoutSession> recent() {
        return sessionRepository.findTop30ByOrderByIdDesc();
    }

    /** Siguiente día de la rotación según la última sesión terminada (1 → 2 → ... → N → 1). */
    @Transactional(readOnly = true)
    public int nextDayNumber() {
        long totalDays = Math.max(routineDayRepository.count(), 1);
        return sessionRepository.findFirstByFinishedAtIsNotNullOrderByIdDesc()
                .map(s -> (int) (s.getDayNumber() % totalDays) + 1)
                .orElse(1);
    }

    /** "Se acabó por hoy": cierra la sesión, calcula duración y guarda peso corporal si viene. */
    @Transactional
    public WorkoutSession finishSession(Long sessionId, Double bodyWeightKg, String notes) {
        WorkoutSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new NotFoundException("Sesión no encontrada: " + sessionId));

        if (session.getFinishedAt() == null) {
            LocalDateTime end = LocalDateTime.now();
            session.setFinishedAt(end);
            long mins = Duration.between(session.getStartedAt(), end).toMinutes();
            session.setDurationMinutes((int) Math.max(mins, 1));
        }
        if (bodyWeightKg != null) {
            session.setBodyWeightKg(bodyWeightKg);
            bodyMetricService.record(new BodyMetricRequest(session.getWorkoutDate(), bodyWeightKg, null));
        }
        if (notes != null && !notes.isBlank()) {
            session.setNotes(notes);
        }
        return sessionRepository.save(session);
    }
}
