package com.co.gymnacio;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Flujo completo: registrar máquina, armar rutina, empezar, máquina ocupada, series, peso, terminar. */
@SpringBootTest
@DirtiesContext
class GymFlowTests {

    @Autowired
    WebApplicationContext context;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    private String json(String s) {
        return s.replace('\'', '"');
    }

    @Test
    void fullWorkoutFlow() throws Exception {
        // Registrar máquinas
        mvc.perform(post("/api/machines").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'name':'Press Pecho','muscleGroup':'Pecho'}")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.available").value(true));
        mvc.perform(post("/api/machines").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'name':'Peck Deck','muscleGroup':'pecho'}")))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/machines").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'name':'','muscleGroup':'Pecho'}")))
                .andExpect(status().isBadRequest());

        // Máquina ocupada → alternativas del mismo grupo muscular
        mvc.perform(get("/api/machines/1/alternatives"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Peck Deck"));

        // Rutina
        mvc.perform(post("/api/routines").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'dayNumber':1,'title':'Día 1: Empuje'}")))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/routines/1/exercises").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'machineId':1,'targetSets':3,'repRange':'10-12'}")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.exercises", hasSize(1)))
                .andExpect(jsonPath("$.exercises[0].machineName").value("Press Pecho"));
        mvc.perform(get("/api/routines/9")).andExpect(status().isNotFound());

        // Empezar rutina (idempotente mientras esté abierta)
        mvc.perform(get("/api/sessions/active")).andExpect(status().isNoContent());
        mvc.perform(post("/api/sessions/start?dayNumber=1"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
        mvc.perform(post("/api/sessions/start?dayNumber=1"))
                .andExpect(jsonPath("$.id").value(1));
        mvc.perform(get("/api/sessions/active")).andExpect(jsonPath("$.dayNumber").value(1));

        // Registrar series
        mvc.perform(post("/api/workout-logs").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'machineId':1,'setNumber':1,'weightKg':40,'repsCompleted':12}")))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/workout-logs").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'machineId':1,'setNumber':2,'weightKg':45,'repsCompleted':10}")))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/workout-logs/last?machineId=1"))
                .andExpect(jsonPath("$.weightKg").value(45.0));
        mvc.perform(get("/api/workout-logs")).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/workout-logs/history?machineId=1")).andExpect(jsonPath("$", hasSize(2)));

        // Registrar peso de hoy (actualiza si ya existe)
        mvc.perform(post("/api/body-metrics").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'weightKg':80.5}")))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/body-metrics").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'weightKg':80.2}")))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/body-metrics")).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/body-metrics/today")).andExpect(jsonPath("$.weightKg").value(80.2));

        // Se acabó por hoy
        mvc.perform(post("/api/sessions/1/finish?bodyWeightKg=80.0&notes=Bien"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.finishedAt").exists())
                .andExpect(jsonPath("$.durationMinutes").value(1));
        mvc.perform(get("/api/sessions/active")).andExpect(status().isNoContent());
        mvc.perform(get("/api/body-metrics/today")).andExpect(jsonPath("$.weightKg").value(80.0));
        mvc.perform(get("/api/sessions/next-day")).andExpect(jsonPath("$.dayNumber").value(1));

        // Fuera de servicio
        mvc.perform(patch("/api/machines/2/availability?available=false"))
                .andExpect(jsonPath("$.available").value(false));
        mvc.perform(get("/api/machines?onlyAvailable=true")).andExpect(jsonPath("$", hasSize(1)));
    }
}
