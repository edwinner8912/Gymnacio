package com.co.gymnacio.controller;

import com.co.gymnacio.dto.BodyMetricRequest;
import com.co.gymnacio.entity.BodyMetricLog;
import com.co.gymnacio.service.BodyMetricService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/body-metrics")
@RequiredArgsConstructor
public class BodyMetricController {

    private final BodyMetricService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BodyMetricLog record(@RequestBody BodyMetricRequest request) {
        return service.record(request);
    }

    @GetMapping
    public List<BodyMetricLog> history() {
        return service.history();
    }

    @GetMapping("/today")
    public ResponseEntity<BodyMetricLog> today() {
        return service.today().map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
