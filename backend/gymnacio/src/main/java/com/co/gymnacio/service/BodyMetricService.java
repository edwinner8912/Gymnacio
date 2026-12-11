package com.co.gymnacio.service;

import com.co.gymnacio.dto.BodyMetricRequest;
import com.co.gymnacio.entity.BodyMetricLog;
import com.co.gymnacio.repository.BodyMetricLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class BodyMetricService {

    private final BodyMetricLogRepository repository;

    /** Registra el peso del día. Si ya había uno ese día, lo actualiza (un registro por día). */
    @Transactional
    public BodyMetricLog record(BodyMetricRequest request) {
        if (request.weightKg() == null || request.weightKg() <= 0 || request.weightKg() > 400) {
            throw new IllegalArgumentException("Peso inválido");
        }
        LocalDate date = request.logDate() != null ? request.logDate() : LocalDate.now();
        BodyMetricLog log = repository.findFirstByLogDateOrderByIdDesc(date)
                .orElseGet(() -> BodyMetricLog.builder().logDate(date).build());
        log.setWeightKg(request.weightKg());
        if (request.notes() != null) {
            log.setNotes(request.notes());
        }
        return repository.save(log);
    }

    @Transactional(readOnly = true)
    public List<BodyMetricLog> history() {
        return repository.findAllByOrderByLogDateDesc();
    }

    @Transactional(readOnly = true)
    public Optional<BodyMetricLog> today() {
        return repository.findFirstByLogDateOrderByIdDesc(LocalDate.now());
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Registro de peso no encontrado: " + id);
        }
        repository.deleteById(id);
    }
}
