package com.co.gymnacio.service;

import com.co.gymnacio.dto.MachineRequest;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.repository.MachineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MachineService {

    private final MachineRepository machineRepository;

    @Transactional(readOnly = true)
    public List<Machine> findAll(boolean onlyAvailable) {
        return onlyAvailable
                ? machineRepository.findByAvailableTrueOrderByNameAsc()
                : machineRepository.findAllByOrderByMuscleGroupAscNameAsc();
    }

    @Transactional(readOnly = true)
    public Machine findById(Long id) {
        return machineRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Máquina no encontrada con id: " + id));
    }

    @Transactional
    public Machine create(MachineRequest request) {
        validate(request);
        Machine machine = Machine.builder()
                .name(request.name().trim())
                .muscleGroup(request.muscleGroup().trim())
                .available(request.available() != null ? request.available() : true)
                .notes(request.notes())
                .build();
        return machineRepository.save(machine);
    }

    @Transactional
    public Machine update(Long id, MachineRequest request) {
        validate(request);
        Machine machine = findById(id);
        machine.setName(request.name().trim());
        machine.setMuscleGroup(request.muscleGroup().trim());
        if (request.available() != null) {
            machine.setAvailable(request.available());
        }
        machine.setNotes(request.notes());
        return machineRepository.save(machine);
    }

    @Transactional
    public Machine setAvailability(Long id, boolean available) {
        Machine machine = findById(id);
        machine.setAvailable(available);
        return machineRepository.save(machine);
    }

    /** Máquinas disponibles del mismo grupo muscular para usar mientras la otra está ocupada. */
    @Transactional(readOnly = true)
    public List<Machine> findAlternatives(Long id) {
        Machine machine = findById(id);
        return machineRepository.findByMuscleGroupIgnoreCaseAndAvailableTrueAndIdNotOrderByNameAsc(
                machine.getMuscleGroup(), machine.getId());
    }

    private void validate(MachineRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException("El nombre de la máquina es obligatorio");
        }
        if (request.muscleGroup() == null || request.muscleGroup().isBlank()) {
            throw new IllegalArgumentException("El grupo muscular es obligatorio");
        }
    }
}
