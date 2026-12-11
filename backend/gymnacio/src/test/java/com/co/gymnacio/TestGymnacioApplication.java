package com.co.gymnacio;

import org.springframework.boot.SpringApplication;

/**
 * Arranca el backend con base de datos H2 en memoria (sin tocar Supabase).
 * Uso: ./mvnw spring-boot:test-run
 */
public class TestGymnacioApplication {
    public static void main(String[] args) {
        SpringApplication.from(GymnacioApplication::main).run(args);
    }
}
