package com.library.management.service;

import com.library.management.dto.RoleRequestDTO;
import com.library.management.dto.RoleResponseDTO;
import com.library.management.entity.Role;
import com.library.management.repository.RoleRepository;
import com.library.management.repository.WorkflowStepRepository;
import com.library.management.entity.WorkflowVersionStatus;
import com.library.management.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final WorkflowStepRepository workflowStepRepository;
    private final UserRepository userRepository;

    public RoleService(
            RoleRepository roleRepository,
            WorkflowStepRepository workflowStepRepository,
            UserRepository userRepository) {

        this.roleRepository = roleRepository;
        this.workflowStepRepository = workflowStepRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public RoleResponseDTO createRole(RoleRequestDTO request) {

        String roleName = request.name()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (roleRepository.existsByNameIgnoreCase(roleName)) {
            throw new IllegalArgumentException(
                    "Role already exists: " + roleName);
        }

        Role role = new Role();

        role.setName(roleName);
        role.setDescription(request.description());
        role.setActive(true);

        Role savedRole = roleRepository.save(role);

        return convertToDTO(savedRole);
    }

    @Transactional(readOnly = true)
    public List<RoleResponseDTO> getAllRoles() {

        return roleRepository.findAll()
                .stream()
                .map(this::convertToDTO)
                .toList();
    }

    private RoleResponseDTO convertToDTO(Role role) {

        return new RoleResponseDTO(
                role.getId(),
                role.getName(),
                role.getDescription(),
                role.isActive(),
                role.getCreatedAt());
    }

    @Transactional
    public RoleResponseDTO updateRole(Long roleId, RoleRequestDTO request) {

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Role not found: " + roleId));

        String newName = request.name()
                .trim()
                .toUpperCase(Locale.ROOT);

        boolean nameChanged = !role.getName().equalsIgnoreCase(newName);

        // Protect built-in system role names
        if (nameChanged &&
                List.of("ADMIN", "MANAGER", "LIBRARIAN", "MEMBER")
                        .contains(role.getName())) {

            throw new IllegalStateException(
                    "System role names cannot be changed");
        }

        if (nameChanged && userRepository.countByRole(role) > 0) {

            throw new IllegalStateException(
                    "Cannot rename a role assigned to existing users");
        }

        if (nameChanged &&
                workflowStepRepository
                        .existsByApproverRole_IdAndWorkflowVersion_Status(
                                roleId,
                                WorkflowVersionStatus.PUBLISHED)) {

            throw new IllegalStateException(
                    "Cannot rename a role used in a published workflow");
        }

        if (nameChanged &&
                roleRepository.existsByNameIgnoreCase(newName)) {

            throw new IllegalArgumentException(
                    "Role already exists: " + newName);
        }

        role.setName(newName);
        role.setDescription(request.description());

        Role updatedRole = roleRepository.save(role);

        return convertToDTO(updatedRole);
    }

    @Transactional
    public RoleResponseDTO deactivateRole(Long roleId) {

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Role not found: " + roleId));

        if (List.of("ADMIN", "MANAGER", "LIBRARIAN", "MEMBER")
                .contains(role.getName())) {

            throw new IllegalStateException(
                    "System roles cannot be deactivated");
        }

        if (userRepository.countByRole(role) > 0) {

            throw new IllegalStateException(
                    "Cannot deactivate a role assigned to existing users");
        }

        if (workflowStepRepository
                .existsByApproverRole_IdAndWorkflowVersion_Status(
                        roleId,
                        WorkflowVersionStatus.PUBLISHED)) {

            throw new IllegalStateException(
                    "Cannot deactivate a role used in a published workflow");
        }

        role.setActive(false);

        Role updatedRole = roleRepository.save(role);

        return convertToDTO(updatedRole);
    }

    @Transactional
    public RoleResponseDTO activateRole(Long roleId) {

        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Role not found: " + roleId));

        role.setActive(true);

        Role updatedRole = roleRepository.save(role);

        return convertToDTO(updatedRole);
    }
}