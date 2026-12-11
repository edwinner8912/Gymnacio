package com.co.gymnacio.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "machines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Machine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name; // Ej: "Press Pecho Sentado", "Remo en Máquina"

    @Column(name = "muscle_group", nullable = false, length = 60)
    private String muscleGroup; // Ej: "Pecho", "Espalda", "Pierna", "Hombro"

    @Column(nullable = false)
    @Builder.Default
    private Boolean available = true; // Para marcar si está disponible o fuera de servicio

    // true si la máquina tiene foto (tabla machine_photos); no se guarda como columna
    @org.hibernate.annotations.Formula("(exists(select 1 from machine_photos p where p.machine_id = id))")
    private Boolean hasPhoto;

    @Column(length = 500)
    private String notes; // Altura de asiento, agarre o tips de postura sin Valsalva
}