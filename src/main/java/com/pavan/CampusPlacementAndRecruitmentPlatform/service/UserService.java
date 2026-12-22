package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.UserRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.UserResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class UserService {

    private static final int RESET_EXPIRY_MINUTES = 10;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, ResetEntry> resetTokens = new ConcurrentHashMap<>();

    private record ResetEntry(String code, LocalDateTime expiresAt) {}

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse createUser(UserRequest request) {

        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email cannot be empty");
        }

        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new IllegalArgumentException("Password cannot be empty");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();

        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("An account with email " + normalizedEmail + " already exists. Please sign in instead.");
        }

        String role = (request.getRole() != null && !request.getRole().isBlank())
                ? request.getRole().toUpperCase().trim().replace("ROLE_", "")
                : "STUDENT";

        if (!role.equals("STUDENT") && !role.equals("RECRUITER") && !role.equals("ADMIN")) {
            throw new IllegalArgumentException("Invalid role. Allowed roles for registration are STUDENT or RECRUITER.");
        }

        if ("ADMIN".equals(role) && userRepository.countByRole("ADMIN") > 0) {
            throw new SecurityException("Admin registration is disabled. A TPO Admin account already exists—public signup is restricted to Students and Recruiters.");
        }

        User user = new User();

        user.setName(request.getName() != null ? request.getName().trim() : "");
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);

        User savedUser = userRepository.save(user);

        return new UserResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getRole()
        );
    }

    public Map<String, Object> generatePasswordResetCode(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email address is required.");
        }
        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("No account found with email: " + normalizedEmail));

        String code = String.format("%06d", secureRandom.nextInt(1_000_000));
        resetTokens.put(normalizedEmail, new ResetEntry(code, LocalDateTime.now().plusMinutes(RESET_EXPIRY_MINUTES)));

        System.out.println("[PASSWORD RESET] Verification code for " + normalizedEmail + " (" + user.getRole() + "): " + code);

        return Map.of(
                "email", user.getEmail(),
                "name", user.getName() != null ? user.getName() : "",
                "role", user.getRole(),
                "resetCode", code,
                "expiresInMinutes", RESET_EXPIRY_MINUTES
        );
    }

    public User resetPasswordWithCode(String email, String code, String newPassword) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email address is required.");
        }
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Verification code is required.");
        }
        if (newPassword == null || newPassword.length() < 4) {
            throw new IllegalArgumentException("New password must be at least 4 characters long.");
        }

        String normalizedEmail = email.trim().toLowerCase();
        ResetEntry entry = resetTokens.get(normalizedEmail);
        if (entry == null) {
            throw new IllegalArgumentException("No reset code requested for this email. Please request a new code.");
        }
        if (LocalDateTime.now().isAfter(entry.expiresAt())) {
            resetTokens.remove(normalizedEmail);
            throw new IllegalArgumentException("Verification code has expired. Please request a new code.");
        }
        if (!entry.code().equals(code.trim())) {
            throw new IllegalArgumentException("Invalid verification code. Please check and try again.");
        }

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("User account not found."));

        user.setPassword(passwordEncoder.encode(newPassword));
        User saved = userRepository.save(user);
        resetTokens.remove(normalizedEmail);
        return saved;
    }

    public void adminResetPassword(String email, String newPassword) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }
        if (newPassword == null || newPassword.length() < 4) {
            throw new IllegalArgumentException("New password must be at least 4 characters long.");
        }
        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + normalizedEmail));
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        resetTokens.remove(normalizedEmail);
    }
}
