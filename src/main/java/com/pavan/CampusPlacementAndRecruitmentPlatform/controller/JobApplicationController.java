package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.AiCandidateMatchResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ApiResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobApplicationResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.JobApplicationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/applications")
public class JobApplicationController {

    private final JobApplicationService jobApplicationService;

    public JobApplicationController(JobApplicationService jobApplicationService) {
        this.jobApplicationService = jobApplicationService;
    }

    @PostMapping("/apply/{jobDriveId}")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> applyForJob(@PathVariable Long jobDriveId, Authentication authentication) {
        try {
            String email = authentication.getName();
            JobApplicationResponse response = jobApplicationService.applyForJob(email, jobDriveId);
            return ResponseEntity.ok(new ApiResponse<>(true, "Successfully applied for the job", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ApiResponse<>(false, e.getMessage(), null));
        }
    }

    @GetMapping("/my-applications")
    public ResponseEntity<ApiResponse<List<JobApplicationResponse>>> getMyApplications(Authentication authentication) {
        String email = authentication.getName();
        List<JobApplicationResponse> responses = jobApplicationService.getMyApplications(email);
        return ResponseEntity.ok(new ApiResponse<>(true, "Fetched your applications", responses));
    }

    @GetMapping("/job/{jobDriveId}")
    public ResponseEntity<ApiResponse<List<JobApplicationResponse>>> getApplicationsForJob(
            @PathVariable Long jobDriveId,
            Authentication authentication) {
        List<JobApplicationResponse> responses = jobApplicationService.getApplicationsForJob(jobDriveId, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Fetched applications for job drive", responses));
    }

    @GetMapping("/job/{jobDriveId}/ai-candidates")
    public ResponseEntity<ApiResponse<List<AiCandidateMatchResponse>>> findAiMatchingCandidates(
            @PathVariable Long jobDriveId,
            Authentication authentication) {
        List<AiCandidateMatchResponse> matches = jobApplicationService.findMatchingCandidatesWithAi(jobDriveId, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "AI candidate matching completed", matches));
    }

    @PutMapping("/{applicationId}/status")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> updateStatus(
            @PathVariable Long applicationId,
            @RequestParam(required = false) String status,
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        String nextStatus = status != null ? status : (body != null ? body.get("status") : null);
        JobApplicationResponse updated = jobApplicationService.updateApplicationStatus(applicationId, nextStatus, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Application status updated to " + updated.getStatus(), updated));
    }
}
