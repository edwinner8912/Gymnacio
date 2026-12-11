package com.co.gymnacio.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "routine_exercises")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoutineExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "routine_day_id", nullable = false)
    private RoutineDay routineDay;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "machine_id", nullable = false)
    private Machine machine;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder; // Orden del ejercicio dentro del día (1, 2, 3...)

    @Column(name = "target_sets", nullable = false)
    @Builder.Default
    private Integer targetSets = 3;

    @Column(name = "rep_range", length = 20)
    @Builder.Default
    private String repRange = "10-12"; // Ej: "10-12"

    @Column(name = "target_weight_kg")
    private Double targetWeightKg; // Peso a usar ese día en este ejercicio (opcional)
}