package com.co.gymnacio.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "routine_days")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoutineDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "day_number", nullable = false, unique = true)
    private Integer dayNumber; // 1 a 4

    @Column(nullable = false, length = 120)
    private String title; // Ej: "Día 1: Empuje Controlado"

    @Column(name = "estimated_minutes")
    @Builder.Default
    private Integer estimatedMinutes = 50; // Meta sub-60 min

    @OneToMany(mappedBy = "routineDay", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<RoutineExercise> exercises = new ArrayList<>();
}
