
package com.library.management.service;

import com.library.management.dto.LibrarianRequestDTO;
import com.library.management.dto.ManagerRequestDTO;
import com.library.management.dto.UserResponseDTO;
import com.library.management.dto.UserUpdateRequestDTO;

import com.library.management.entity.Role;
import com.library.management.entity.User;

import com.library.management.repository.RoleRepository;
import com.library.management.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UserService {

        private final UserRepository userRepository;
        private final RoleRepository roleRepository;
        private final PasswordEncoder passwordEncoder;

        public UserService(
                        UserRepository userRepository,
                        RoleRepository roleRepository,
                        PasswordEncoder passwordEncoder) {

                this.userRepository = userRepository;
                this.roleRepository = roleRepository;
                this.passwordEncoder = passwordEncoder;
        }

        public String createLibrarian(LibrarianRequestDTO request) {

                if (userRepository.existsByEmail(request.email())) {
                        throw new IllegalArgumentException(
                                        "Email is already registered");
                }

                Role librarianRole = getActiveRole("LIBRARIAN");

                User librarian = new User();

                librarian.setName(request.name());
                librarian.setEmail(request.email());
                librarian.setPassword(
                                passwordEncoder.encode(request.password()));

                librarian.setRole(librarianRole);
                librarian.setEnabled(true);

                userRepository.save(librarian);

                return "Librarian account created successfully";
        }

        // Get all members and librarians
        public List<UserResponseDTO> getAllUsers() {
                return userRepository.findAllMembersAndLibrarians();
        }

        public UserResponseDTO updateUser(
                        Long id,
                        UserUpdateRequestDTO request) {

                User user = userRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("User not found with ID: " + id));

                if (isAdmin(user)) {
                        throw new RuntimeException(
                                        "Admin account cannot be updated through this API");
                }

                userRepository.findByEmail(request.email())
                                .filter(existingUser -> !existingUser.getId().equals(id))
                                .ifPresent(existingUser -> {
                                        throw new IllegalArgumentException(
                                                        "Email is already registered");
                                });

                user.setName(request.name());
                user.setEmail(request.email());
                user.setEnabled(request.enabled());

                User updatedUser = userRepository.save(user);

                return new UserResponseDTO(
                                updatedUser.getId(),
                                updatedUser.getName(),
                                updatedUser.getEmail(),
                                updatedUser.getRole(),
                                updatedUser.isEnabled(),
                                updatedUser.getCreatedAt());
        }

        public List<UserResponseDTO> getAllMembers() {

                Role memberRole = roleRepository.findByName("MEMBER")
                                .orElseThrow(() -> new IllegalStateException("MEMBER role not found"));

                return userRepository.findByRoleIn(List.of(memberRole))
                                .stream()
                                .filter(User::isEnabled)
                                .map(user -> new UserResponseDTO(
                                                user.getId(),
                                                user.getName(),
                                                user.getEmail(),
                                                user.getRole(),
                                                user.isEnabled(),
                                                user.getCreatedAt()))
                                .toList();
        }

        public String disableUser(Long id) {

                User user = userRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("User not found with ID: " + id));

                if (isAdmin(user)) {
                        throw new RuntimeException(
                                        "Admin account cannot be disabled through this API");
                }

                user.setEnabled(false);
                userRepository.save(user);

                return "User disabled successfully";
        }

        public String createManager(ManagerRequestDTO request) {

                if (userRepository.existsByEmail(request.email())) {
                        throw new IllegalArgumentException(
                                        "Email is already registered");
                }

                Role managerRole = getActiveRole("MANAGER");

                User manager = new User();

                manager.setName(request.name());
                manager.setEmail(request.email());
                manager.setPassword(
                                passwordEncoder.encode(request.password()));

                manager.setRole(managerRole);
                manager.setEnabled(true);

                userRepository.save(manager);

                return "Manager account created successfully";
        }

        public UserResponseDTO getUserById(Long id) {

                User user = userRepository.findById(id)
                                .orElseThrow(() -> new RuntimeException("User not found with ID: " + id));

                if (isAdmin(user)) {
                        throw new RuntimeException("Admin user not found");
                }

                return new UserResponseDTO(
                                user.getId(),
                                user.getName(),
                                user.getEmail(),
                                user.getRole(),
                                user.isEnabled(),
                                user.getCreatedAt());
        }

        private Role getActiveRole(String roleName) {

                return roleRepository.findByName(roleName)
                                .filter(Role::isActive)
                                .orElseThrow(() -> new IllegalStateException(
                                                roleName + " role is not available"));
        }

        private boolean isAdmin(User user) {
                return "ADMIN".equals(user.getRole().getName());
        }
}
