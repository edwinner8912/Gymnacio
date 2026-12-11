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

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Peso objetivo por ejercicio, peso de la sesión anterior y fotos de máquinas. */
@SpringBootTest
@DirtiesContext
class WeightsAndPhotosTests {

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
    void targetWeightPreviousSessionAndPhoto() throws Exception {
        mvc.perform(post("/api/machines").contentType(MediaType.APPLICATION_JSON)
                .content(json("{'name':'Prensa','muscleGroup':'Pierna'}"))).andExpect(status().isCreated());
        mvc.perform(post("/api/routines").contentType(MediaType.APPLICATION_JSON)
                .content(json("{'dayNumber':1,'title':'Pierna'}"))).andExpect(status().isCreated());

        // Peso objetivo al agregar el ejercicio
        mvc.perform(post("/api/routines/1/exercises").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'machineId':1,'targetSets':3,'repRange':'10','targetWeightKg':60}")))
                .andExpect(jsonPath("$.exercises[0].targetWeightKg").value(60.0))
                .andExpect(jsonPath("$.exercises[0].lastWeightKg").doesNotExist())
                .andExpect(jsonPath("$.exercises[0].machineHasPhoto").value(false));

        // Editar solo el peso (series y reps se mantienen)
        mvc.perform(put("/api/routines/1/exercises/1").contentType(MediaType.APPLICATION_JSON)
                        .content(json("{'targetWeightKg':65}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises[0].targetWeightKg").value(65.0))
                .andExpect(jsonPath("$.exercises[0].targetSets").value(3));

        // Sesión anterior (hace 3 días) y una serie de hoy
        String before = LocalDate.now().minusDays(3).toString();
        mvc.perform(post("/api/workout-logs").contentType(MediaType.APPLICATION_JSON)
                .content(json("{'machineId':1,'setNumber':1,'weightKg':55,'repsCompleted':12,'workoutDate':'" + before + "'}")));
        mvc.perform(post("/api/workout-logs").contentType(MediaType.APPLICATION_JSON)
                .content(json("{'machineId':1,'setNumber':2,'weightKg':60,'repsCompleted':10,'workoutDate':'" + before + "'}")));
        mvc.perform(post("/api/workout-logs").contentType(MediaType.APPLICATION_JSON)
                .content(json("{'machineId':1,'setNumber':1,'weightKg':70,'repsCompleted':8}")));

        // "Peso del día anterior" ignora lo de hoy
        mvc.perform(get("/api/workout-logs/previous?machineId=1"))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].weightKg").value(55.0))
                .andExpect(jsonPath("$[1].weightKg").value(60.0));
        mvc.perform(get("/api/routines/1"))
                .andExpect(jsonPath("$.exercises[0].lastWeightKg").value(60.0))
                .andExpect(jsonPath("$.exercises[0].lastReps").value(10))
                .andExpect(jsonPath("$.exercises[0].lastDate").value(before));

        // Fotos
        byte[] fakeJpeg = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};
        mvc.perform(get("/api/machines/1/photo")).andExpect(status().isNotFound());
        mvc.perform(put("/api/machines/1/photo").contentType("image/jpeg").content(fakeJpeg))
                .andExpect(status().isNoContent());
        mvc.perform(put("/api/machines/1/photo").contentType("text/plain").content("hola"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/machines/1/photo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(content().bytes(fakeJpeg));
        mvc.perform(get("/api/machines")).andExpect(jsonPath("$[0].hasPhoto").value(true));
        mvc.perform(get("/api/routines/1")).andExpect(jsonPath("$.exercises[0].machineHasPhoto").value(true));
        mvc.perform(delete("/api/machines/1/photo")).andExpect(status().isNoContent());
        mvc.perform(get("/api/machines")).andExpect(jsonPath("$[0].hasPhoto").value(false));
    }
}
