package com.co.gymnacio.dto;

public record MachineRequest(
        String name,
        String muscleGroup,
        Boolean available,
        String notes
) {}