package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ApiResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.AuthResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.LoginRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.security.JwtService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.CustomUserDetailsService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final UserService userService;
    private final CustomUserDetailsService userDetailsService;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtService jwtService,
                          UserRepository userRepository,
                          UserService userService,
                          CustomUserDetailsService userDetailsService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.userService = userService;
        this.userDetailsService = userDetailsService;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@RequestBody LoginRequest request) {

        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";

        var authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        email,
                        request.getPassword()
                )
        );

        String token = jwtService.generateToken(
                (UserDetails) authentication.getPrincipal()
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        AuthResponse authResponse = new AuthResponse(token, user.getEmail(), user.getName(), user.getRole());

        return ResponseEntity.ok(new ApiResponse<>(true, "Login successful", authResponse));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Map<String, Object>>> forgotPassword(@RequestBody Map<String, String> body) {
        Map<String, Object> result = userService.generatePasswordResetCode(body.get("email"));
        return ResponseEntity.ok(new ApiResponse<>(true, "Password reset code generated", result));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<AuthResponse>> resetPassword(@RequestBody Map<String, String> body) {
        User updatedUser = userService.resetPasswordWithCode(
                body.get("email"),
                body.get("code"),
                body.get("newPassword")
        );

        UserDetails userDetails = userDetailsService.loadUserByUsername(updatedUser.getEmail());
        String token = jwtService.generateToken(userDetails);
        AuthResponse authResponse = new AuthResponse(
                token,
                updatedUser.getEmail(),
                updatedUser.getName(),
                updatedUser.getRole()
        );

        return ResponseEntity.ok(new ApiResponse<>(true, "Password reset successfully", authResponse));
    }
}
