package com.co.gymnacio.dto;

import java.time.LocalDate;

public record BodyMetricRequest(
        LocalDate logDate,
        Double weightKg,
        String notes
) {}
