package com.co.gymnacio.service;

import com.co.gymnacio.dto.MachineRequest;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.entity.MachinePhoto;
import com.co.gymnacio.repository.MachinePhotoRepository;
import com.co.gymnacio.repository.MachineRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MachineService {

    private final MachineRepository machineRepository;
    private final MachinePhotoRepository photoRepository;

    private static final Set<String> PHOTO_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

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

    @Transactional
    public void savePhoto(Long machineId, String contentType, byte[] data) {
        findById(machineId);
        String type = contentType == null ? "" : contentType.split(";")[0].trim().toLowerCase();
        if (!PHOTO_TYPES.contains(type)) {
            throw new IllegalArgumentException("La foto debe ser JPG, PNG o WEBP");
        }
        if (data == null || data.length == 0) {
            throw new IllegalArgumentException("La foto está vacía");
        }
        if (data.length > MachinePhoto.MAX_BYTES) {
            throw new IllegalArgumentException("La foto es muy grande (máximo 2 MB)");
        }
        photoRepository.save(MachinePhoto.builder()
                .machineId(machineId)
                .contentType(type)
                .data(data)
                .updatedAt(LocalDateTime.now())
                .build());
    }

    @Transactional(readOnly = true)
    public Optional<MachinePhoto> findPhoto(Long machineId) {
        return photoRepository.findById(machineId);
    }

    @Transactional
    public void deletePhoto(Long machineId) {
        photoRepository.deleteById(machineId);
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
