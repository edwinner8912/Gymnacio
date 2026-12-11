package com.co.gymnacio;

import com.co.gymnacio.config.AccessKeyFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Con APP_ACCESS_KEY configurada, la API exige la cabecera X-Access-Key. */
@SpringBootTest(properties = "app.access-key=secreto123")
@DirtiesContext
class AccessKeyTests {

    @Autowired
    WebApplicationContext context;

    @Autowired
    AccessKeyFilter accessKeyFilter;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(accessKeyFilter).build();
    }

    @Test
    void rejectsMissingOrWrongKey() throws Exception {
        mvc.perform(get("/api/machines")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/machines").header(AccessKeyFilter.HEADER, "otra")).andExpect(status().isUnauthorized());
    }

    @Test
    void acceptsCorrectKey() throws Exception {
        mvc.perform(get("/api/machines").header(AccessKeyFilter.HEADER, "secreto123")).andExpect(status().isOk());
    }
}
