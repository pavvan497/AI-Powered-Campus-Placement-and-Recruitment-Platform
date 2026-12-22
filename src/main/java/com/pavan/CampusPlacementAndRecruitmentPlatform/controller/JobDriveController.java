package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.ApiResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobDriveRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobDriveResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.JobDriveService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/jobs")
public class JobDriveController {

    private final JobDriveService jobDriveService;

    public JobDriveController(JobDriveService jobDriveService) {
        this.jobDriveService = jobDriveService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<JobDriveResponse>> createJob(
            @Valid @RequestBody JobDriveRequest request,
            Authentication authentication) {
        String email = authentication.getName();
        JobDriveResponse response = jobDriveService.createJobDrive(email, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Job Drive posted successfully", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<JobDriveResponse>>> getAllActiveJobs() {
        List<JobDriveResponse> jobs = jobDriveService.getAllActiveJobs();
        return ResponseEntity.ok(new ApiResponse<>(true, "Active jobs retrieved", jobs));
    }

    @GetMapping("/my-jobs")
    public ResponseEntity<ApiResponse<List<JobDriveResponse>>> getMyJobs(Authentication authentication) {
        List<JobDriveResponse> jobs = jobDriveService.getJobsByRecruiter(authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Recruiter job drives retrieved", jobs));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<JobDriveResponse>> getJobById(@PathVariable Long id) {
        JobDriveResponse job = jobDriveService.getJobDriveById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Job retrieved", job));
    }

    @PutMapping("/{id}/toggle")
    public ResponseEntity<ApiResponse<JobDriveResponse>> toggleJobStatus(
            @PathVariable Long id,
            Authentication authentication) {
        JobDriveResponse job = jobDriveService.toggleJobStatus(id, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Job drive status updated", job));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteJob(
            @PathVariable Long id,
            Authentication authentication) {
        jobDriveService.deleteJobDrive(id, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Job drive deleted successfully", null));
    }
}
