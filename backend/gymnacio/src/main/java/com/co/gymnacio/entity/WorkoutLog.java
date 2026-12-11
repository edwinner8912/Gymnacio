package com.co.gymnacio.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "workout_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkoutLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "workout_date", nullable = false)
    private LocalDate workoutDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "machine_id", nullable = false)
    private Machine machine;

    @Column(name = "set_number", nullable = false)
    private Integer setNumber; // 1, 2, 3...

    @Column(name = "weight_kg", nullable = false)
    private Double weightKg;

    @Column(name = "reps_completed", nullable = false)
    private Integer repsCompleted;

    @Column(name = "body_weight_kg")
    private Double bodyWeightKg; // Opcional si te pesaste ese día

    @Column(length = 250)
    private String notes; // Ej: "Ritmo controlado, sin agitarme"
}