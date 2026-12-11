package com.co.gymnacio.controller;

import com.co.gymnacio.dto.MachineRequest;
import com.co.gymnacio.entity.Machine;
import com.co.gymnacio.service.MachineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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

    /** Subir/reemplazar la foto: cuerpo = bytes de la imagen, Content-Type = image/jpeg|png|webp. */
    @PutMapping("/{id}/photo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void uploadPhoto(@PathVariable Long id,
                            @RequestHeader(HttpHeaders.CONTENT_TYPE) String contentType,
                            @RequestBody byte[] data) {
        machineService.savePhoto(id, contentType, data);
    }

    @GetMapping("/{id}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        return machineService.findPhoto(id)
                .map(p -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(p.getContentType()))
                        .cacheControl(CacheControl.noCache())
                        .body(p.getData()))
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}/photo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(@PathVariable Long id) {
        machineService.deletePhoto(id);
    }

    /** "Máquina ocupada": alternativas disponibles del mismo grupo muscular. */
    @GetMapping("/{id}/alternatives")
    public List<Machine> alternatives(@PathVariable Long id) {
        return machineService.findAlternatives(id);
    }
}
