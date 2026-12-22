package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ApiResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.StudentProfileRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.StudentProfileResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.model.GeneralResumeReview;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.AiService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.PdfService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.StudentProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/student/profile")
public class StudentProfileController {

    private final StudentProfileService studentProfileService;
    private final AiService aiService;
    private final PdfService pdfService;

    public StudentProfileController(
            StudentProfileService studentProfileService,
            AiService aiService,
            PdfService pdfService) {
        this.studentProfileService = studentProfileService;
        this.aiService = aiService;
        this.pdfService = pdfService;
    }

    @PostMapping("/resume")
    public ResponseEntity<ApiResponse<StudentProfileResponse>> uploadResume(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        try {
            String email = authentication.getName();

            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body(
                        new ApiResponse<>(false, "Resume file cannot be empty.", null)
                );
            }

            // 1. Extract text from PDF
            String resumeText = pdfService.extractText(file);

            if (resumeText == null || resumeText.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(
                        new ApiResponse<>(false, "Failed to extract text from PDF. The file might be an image or corrupted.", null)
                );
            }

            // 2. Perform general AI analysis
            GeneralResumeReview review = aiService.analyzeResume(resumeText);

            // 3. Format extracted skills into a single string for storage
            String skillsString = review.getExtractedSkills() != null
                    ? String.join(", ", review.getExtractedSkills())
                    : "";

            // 4. Update or auto-create profile
            StudentProfileResponse response = studentProfileService.updateResumeAnalysis(
                    email,
                    file.getOriginalFilename(),
                    review.getAtsScore(),
                    skillsString,
                    review.getAiFeedback(),
                    resumeText
            );

            return ResponseEntity.ok(
                    new ApiResponse<>(true, "Resume uploaded and analyzed successfully", response)
            );
        } catch (Exception e) {
            e.printStackTrace();
            String rootCause = e.getCause() != null ? e.getCause().getMessage() : "No underlying cause";
            return ResponseEntity.badRequest().body(
                    new ApiResponse<>(false, "Failed to process resume: " + e.getMessage() + " | Root Cause: " + rootCause, null)
            );
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<StudentProfileResponse>> createProfile(
            @Valid @RequestBody StudentProfileRequest request,
            Authentication authentication) {

        String email = authentication.getName();

        studentProfileService.createProfile(
                email,
                request.getPhone(),
                request.getBranch(),
                request.getCgpa(),
                request.getGraduationYear(),
                request.getSkills()
        );

        StudentProfileResponse response = studentProfileService.getProfile(email);

        return ResponseEntity.ok(
                new ApiResponse<>(true, "Student profile created successfully", response)
        );
    }

    @GetMapping
    public ResponseEntity<ApiResponse<StudentProfileResponse>> getProfile(
            Authentication authentication) {
        String email = authentication.getName();
        StudentProfileResponse response = studentProfileService.getProfile(email);
        String msg = response != null ? "Profile retrieved successfully" : "Profile not created yet";
        return ResponseEntity.ok(
                new ApiResponse<>(true, msg, response)
        );
    }

    @PutMapping
    public ResponseEntity<ApiResponse<StudentProfileResponse>> updateProfile(
            @Valid @RequestBody StudentProfileRequest request,
            Authentication authentication) {
        String email = authentication.getName();
        StudentProfileResponse response = studentProfileService.updateProfile(email, request);
        return ResponseEntity.ok(
                new ApiResponse<>(true, "Profile updated successfully", response)
        );
    }
}
