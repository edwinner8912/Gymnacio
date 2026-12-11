package com.co.gymnacio.repository;

import com.co.gymnacio.entity.Machine;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MachineRepository extends JpaRepository<Machine, Long> {
    List<Machine> findByAvailableTrueOrderByNameAsc();

    List<Machine> findAllByOrderByMuscleGroupAscNameAsc();

    // Alternativas cuando una máquina está ocupada: mismo grupo muscular, disponibles, distinta máquina
    List<Machine> findByMuscleGroupIgnoreCaseAndAvailableTrueAndIdNotOrderByNameAsc(String muscleGroup, Long id);
}
