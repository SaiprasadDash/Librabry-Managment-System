package com.library.management.config;

import com.library.management.entity.Role;
import com.library.management.entity.User;
import com.library.management.repository.RoleRepository;
import com.library.management.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminInitializer {

    @Value("${ADMIN_PASSWORD}")
    private String adminPassword;

    @Bean
    public CommandLineRunner createAdmin(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            if (adminPassword == null || adminPassword.isBlank()) {
                throw new IllegalStateException(
                        "ADMIN_PASSWORD environment variable must be configured.");
            }

            // Create default roles if they don't exist
            Role adminRole = createRoleIfNotExists(
                    roleRepository, "ADMIN", "System administrator");

            createRoleIfNotExists(
                    roleRepository, "MANAGER", "Library manager");

            createRoleIfNotExists(
                    roleRepository, "LIBRARIAN", "Library operations");

            createRoleIfNotExists(
                    roleRepository, "MEMBER", "Library member");

            String adminEmail = "admin@gmail.com";

            if (userRepository.existsByEmail(adminEmail)) {
                System.out.println("Admin account already exists.");
                return;
            }

            User admin = new User();

            admin.setName("Administrator");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole(adminRole);
            admin.setEnabled(true);

            userRepository.save(admin);

            System.out.println("Initial ADMIN account created successfully.");
        };
    }

    private Role createRoleIfNotExists(
            RoleRepository roleRepository,
            String name,
            String description) {

        return roleRepository.findByName(name)
                .orElseGet(() -> {

                    Role role = new Role();

                    role.setName(name);
                    role.setDescription(description);
                    role.setActive(true);

                    return roleRepository.save(role);
                });
    }
}