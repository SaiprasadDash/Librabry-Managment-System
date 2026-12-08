
package com.library.management.service;

import com.library.management.dto.AuthResponseDTO;
import com.library.management.dto.LoginRequestDTO;
import com.library.management.dto.RegisterRequestDTO;
import com.library.management.entity.Role;
import com.library.management.entity.User;
import com.library.management.repository.RoleRepository;
import com.library.management.repository.UserRepository;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class AuthService {

        private final UserRepository userRepository;
        private final RoleRepository roleRepository;
        private final PasswordEncoder passwordEncoder;
        private final JwtService jwtService;
        private final AuthenticationManager authenticationManager;

        public AuthService(
                        UserRepository userRepository,
                        RoleRepository roleRepository,
                        PasswordEncoder passwordEncoder,
                        JwtService jwtService,
                        AuthenticationManager authenticationManager) {

                this.userRepository = userRepository;
                this.roleRepository = roleRepository;
                this.passwordEncoder = passwordEncoder;
                this.jwtService = jwtService;
                this.authenticationManager = authenticationManager;
        }

        public AuthResponseDTO register(RegisterRequestDTO request) {

                String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

                if (userRepository.existsByEmail(email)) {
                        throw new IllegalArgumentException(
                                        "Email is already registered");
                }

                Role memberRole = roleRepository.findByName("MEMBER")
                                .filter(Role::isActive)
                                .orElseThrow(() -> new IllegalStateException(
                                                "MEMBER role is not available"));

                User user = new User();
                user.setName(request.getName());
                user.setEmail(email);
                user.setPassword(passwordEncoder.encode(request.getPassword()));
                user.setRole(memberRole);
                user.setEnabled(true);

                userRepository.save(user);

                String token = jwtService.generateToken(user.getEmail());

                return new AuthResponseDTO(
                                "Registration successful",
                                token,
                                user.getEmail(),
                                user.getRole().getName());
        }

        public AuthResponseDTO login(LoginRequestDTO request) {

                String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

                authenticationManager.authenticate(
                                new UsernamePasswordAuthenticationToken(
                                                email,
                                                request.getPassword()));

                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new IllegalArgumentException("User not found"));

                String token = jwtService.generateToken(user.getEmail());

                return new AuthResponseDTO(
                                "Login successful",
                                token,
                                user.getEmail(),
                                user.getRole().getName());
        }
}
