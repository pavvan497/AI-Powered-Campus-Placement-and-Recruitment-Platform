package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.AdviceRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ApiResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ResumeReviewRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobDrive;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.StudentProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.model.ResumeReview;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.JobDriveRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.AiService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.PdfService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.StudentProfileService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/ai")
public class AiController {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    private final AiService aiService;
    private final PdfService pdfService;
    private final StudentProfileService studentProfileService;
    private final JobDriveRepository jobDriveRepository;

    public AiController(
            AiService aiService,
            PdfService pdfService,
            StudentProfileService studentProfileService,
            JobDriveRepository jobDriveRepository) {

        this.aiService = aiService;
        this.pdfService = pdfService;
        this.studentProfileService = studentProfileService;
        this.jobDriveRepository = jobDriveRepository;
    }

    // Simple text-based resume review
    @GetMapping("/review")
    public ResumeReview review(
            @RequestParam String resume,
            @RequestParam String jobDescription) {

        return aiService.reviewResume(
                resume,
                jobDescription
        );
    }

    // Compare logged-in student's saved resume/profile against a specific Job Drive's JD
    @PostMapping("/compare-job/{jobDriveId}")
    public ApiResponse<ResumeReview> compareSavedResumeWithJob(
            @PathVariable Long jobDriveId,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {

        String email = authentication.getName();
        StudentProfile profile = studentProfileService.getProfileEntity(email);

        JobDrive job = jobDriveRepository.findById(jobDriveId)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));

        String resumeContent = profile.getResumeText();
        if (resumeContent == null || resumeContent.isBlank()) {
            // Fallback to profile skills + feedback if PDF text wasn't stored previously
            String skills = profile.getSkills() != null ? profile.getSkills() : "";
            String extracted = profile.getExtractedSkills() != null ? profile.getExtractedSkills() : "";
            String feedback = profile.getAiFeedback() != null ? profile.getAiFeedback() : "";
            resumeContent = "Branch: " + profile.getBranch()
                    + "\nCGPA: " + profile.getCgpa()
                    + "\nGraduation Year: " + profile.getGraduationYear()
                    + "\nSkills: " + skills + ", " + extracted
                    + "\nPrevious Summary: " + feedback;
            if (skills.isBlank() && extracted.isBlank()) {
                throw new IllegalArgumentException("Please upload your PDF resume or add skills to your profile before comparing.");
            }
        }

        String jobDescription = "Company: " + job.getCompany().getName()
                + "\nRole: " + job.getTitle()
                + "\nRequired Skills: " + (job.getRequiredSkills() != null ? job.getRequiredSkills() : "N/A")
                + "\nMinimum CGPA: " + (job.getMinimumCgpa() != null ? job.getMinimumCgpa() : "N/A")
                + "\nEligible Branches: " + (job.getEligibleBranches() != null ? job.getEligibleBranches() : "All")
                + "\nDescription: " + job.getDescription();

        String conversationId = (body != null && body.get("conversationId") != null && !body.get("conversationId").isBlank())
                ? body.get("conversationId")
                : email + "-job-" + jobDriveId;

        ResumeReview result = aiService.reviewResume(resumeContent, jobDescription, conversationId);
        return new ApiResponse<>(true, "Resume compared against Job Description successfully", result);
    }

    // Extract text from PDF
    @PostMapping("/extract")
    public String extractResume(
            @RequestParam("resume") MultipartFile resume)
            throws IOException {

        return pdfService.extractText(resume);
    }

    @PostMapping("/review-pdf")
    public ApiResponse<ResumeReview> reviewPdf(
            @RequestPart("resume") MultipartFile resume,
            @Valid @ModelAttribute ResumeReviewRequest request)
            throws IOException {

        if (resume.isEmpty()) {
            throw new IllegalArgumentException("Resume file cannot be empty");
        }

        if (resume.getOriginalFilename() == null ||
                !resume.getOriginalFilename().toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Only PDF files are allowed");
        }

        if (resume.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Resume file size must not exceed 5 MB");
        }

        String resumeText = pdfService.extractText(resume);

        return new ApiResponse<>(
                true,
                "Resume reviewed successfully",
                aiService.reviewResume(
                        resumeText,
                        request.getJobDescription(),
                        request.getConversationId()
                )
        );
    }

    // Follow-up advice using conversation memory
    @PostMapping("/advice")
    public ApiResponse<String> getAdvice(@Valid @RequestBody AdviceRequest request) {

        String advice = aiService.getAdvice(
                request.getQuestion(),
                request.getConversationId()
        );

        return new ApiResponse<>(
                true,
                "Advice generated successfully",
                advice
        );
    }
}
