package com.co.gymnacio.controller;

import com.co.gymnacio.dto.MachineRequest;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.service.MachineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/machines")
@RequiredArgsConstructor
public class MachineController {

    private final MachineService machineService;

    @GetMapping
    public List<Machine> list(@RequestParam(defaultValue = "false") boolean onlyAvailable) {
        return machineService.findAll(onlyAvailable);
    }

    @GetMapping("/{id}")
    public Machine get(@PathVariable Long id) {
        return machineService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Machine create(@RequestBody MachineRequest request) {
        return machineService.create(request);
    }

    @PutMapping("/{id}")
    public Machine update(@PathVariable Long id, @RequestBody MachineRequest request) {
        return machineService.update(id, request);
    }

    /** Marcar fuera de servicio / disponible. */
    @PatchMapping("/{id}/availability")
    public Machine setAvailability(@PathVariable Long id, @RequestParam boolean available) {
        return machineService.setAvailability(id, available);
    }

    /** "Máquina ocupada": alternativas disponibles del mismo grupo muscular. */
    @GetMapping("/{id}/alternatives")
    public List<Machine> alternatives(@PathVariable Long id) {
        return machineService.findAlternatives(id);
    }
}
