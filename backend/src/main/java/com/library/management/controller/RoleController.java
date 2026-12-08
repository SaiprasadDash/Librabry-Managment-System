package com.library.management.controller;

import com.library.management.dto.RoleRequestDTO;
import com.library.management.dto.RoleResponseDTO;
import com.library.management.service.RoleService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/roles")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class RoleController {

    private final RoleService roleService;

    @PostMapping
    public ResponseEntity<RoleResponseDTO> createRole(
            @Valid @RequestBody RoleRequestDTO request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(roleService.createRole(request));
    }

    @GetMapping
    public ResponseEntity<List<RoleResponseDTO>> getAllRoles() {

        return ResponseEntity.ok(roleService.getAllRoles());
    }

    @PutMapping("/{roleId}")
    public ResponseEntity<RoleResponseDTO> updateRole(
            @PathVariable Long roleId,
            @Valid @RequestBody RoleRequestDTO request) {

        return ResponseEntity.ok(
                roleService.updateRole(roleId, request));
    }

    @PostMapping("/{roleId}/deactivate")
    public ResponseEntity<RoleResponseDTO> deactivateRole(
            @PathVariable Long roleId) {

        return ResponseEntity.ok(
                roleService.deactivateRole(roleId));
    }

    @PostMapping("/{roleId}/activate")
    public ResponseEntity<RoleResponseDTO> activateRole(
            @PathVariable Long roleId) {

        return ResponseEntity.ok(
                roleService.activateRole(roleId));
    }
}