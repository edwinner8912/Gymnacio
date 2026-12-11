package com.co.gymnacio.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** Foto de una máquina (una por máquina). Se guarda aparte para no cargarla al listar máquinas. */
@Entity
@Table(name = "machine_photos")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MachinePhoto {

    @Id
    @Column(name = "machine_id")
    private Long machineId;

    @Column(name = "content_type", nullable = false, length = 50)
    private String contentType;

    @Column(nullable = false, length = MachinePhoto.MAX_BYTES)
    private byte[] data;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public static final int MAX_BYTES = 2_000_000;
}
