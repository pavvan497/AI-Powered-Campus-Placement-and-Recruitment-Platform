package com.pavan.CampusPlacementAndRecruitmentPlatform.controller;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.*;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.AdminService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.CompanyService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.JobApplicationService;
import com.pavan.CampusPlacementAndRecruitmentPlatform.service.JobDriveService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private final AdminService adminService;
    private final CompanyService companyService;
    private final JobDriveService jobDriveService;
    private final JobApplicationService jobApplicationService;
    private final com.pavan.CampusPlacementAndRecruitmentPlatform.service.UserService userService;

    public AdminController(AdminService adminService,
                           CompanyService companyService,
                           JobDriveService jobDriveService,
                           JobApplicationService jobApplicationService,
                           com.pavan.CampusPlacementAndRecruitmentPlatform.service.UserService userService) {
        this.adminService = adminService;
        this.companyService = companyService;
        this.jobDriveService = jobDriveService;
        this.jobApplicationService = jobApplicationService;
        this.userService = userService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboard() {
        AdminDashboardResponse response = adminService.getDashboardStats();
        return ResponseEntity.ok(new ApiResponse<>(true, "Admin dashboard stats retrieved successfully", response));
    }

    // ==================== STUDENTS ====================

    @GetMapping("/students")
    public ResponseEntity<ApiResponse<List<AdminStudentDto>>> getAllStudents() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Students retrieved", adminService.getAllStudents()));
    }

    @PostMapping("/students")
    public ResponseEntity<ApiResponse<AdminStudentDto>> createStudent(@RequestBody AdminStudentDto request) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Student created successfully", adminService.createStudent(request)));
    }

    @PutMapping("/students/{userId}")
    public ResponseEntity<ApiResponse<AdminStudentDto>> updateStudent(
            @PathVariable Long userId,
            @RequestBody AdminStudentDto request) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Student updated successfully", adminService.updateStudent(userId, request)));
    }

    @DeleteMapping("/students/{userId}")
    public ResponseEntity<ApiResponse<Void>> deleteStudent(@PathVariable Long userId) {
        adminService.deleteStudent(userId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Student removed successfully", null));
    }

    // ==================== COMPANIES ====================

    @GetMapping("/companies")
    public ResponseEntity<ApiResponse<List<CompanyResponse>>> getAllCompanies() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Companies retrieved", adminService.getAllCompanies()));
    }

    @PostMapping("/companies")
    public ResponseEntity<ApiResponse<CompanyResponse>> createCompany(@Valid @RequestBody CompanyRequest request) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Company created successfully", companyService.createCompany(request)));
    }

    @PutMapping("/companies/{id}")
    public ResponseEntity<ApiResponse<CompanyResponse>> updateCompany(
            @PathVariable Long id,
            @Valid @RequestBody CompanyRequest request) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Company updated successfully", adminService.updateCompany(id, request)));
    }

    @DeleteMapping("/companies/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCompany(@PathVariable Long id) {
        adminService.deleteCompany(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Company removed successfully", null));
    }

    // ==================== RECRUITERS ====================

    @GetMapping("/recruiters")
    public ResponseEntity<ApiResponse<List<RecruiterProfileResponse>>> getAllRecruiters() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Recruiters retrieved", adminService.getAllRecruiters()));
    }

    @DeleteMapping("/recruiters")
    public ResponseEntity<ApiResponse<Void>> deleteRecruiter(@RequestParam String email) {
        adminService.deleteRecruiterByEmail(email);
        return ResponseEntity.ok(new ApiResponse<>(true, "Recruiter removed successfully", null));
    }

    @PutMapping("/users/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetUserPassword(@RequestBody Map<String, String> body) {
        userService.adminResetPassword(body.get("email"), body.get("newPassword"));
        return ResponseEntity.ok(new ApiResponse<>(true, "Password updated successfully", null));
    }

    // ==================== JOB DRIVES ====================

    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<List<JobDriveResponse>>> getAllJobs() {
        return ResponseEntity.ok(new ApiResponse<>(true, "All job drives retrieved", adminService.getAllJobs()));
    }

    @PostMapping("/jobs/{companyId}")
    public ResponseEntity<ApiResponse<JobDriveResponse>> createJobForCompany(
            @PathVariable Long companyId,
            @Valid @RequestBody JobDriveRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(new ApiResponse<>(
                true, "Job drive created successfully",
                adminService.createJobAsAdmin(companyId, request, authentication.getName())
        ));
    }

    @PutMapping("/jobs/{id}")
    public ResponseEntity<ApiResponse<JobDriveResponse>> updateJob(
            @PathVariable Long id,
            @Valid @RequestBody JobDriveRequest request) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Job drive updated successfully", adminService.updateJobAsAdmin(id, request)));
    }

    @PutMapping("/jobs/{id}/toggle")
    public ResponseEntity<ApiResponse<JobDriveResponse>> toggleJob(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(new ApiResponse<>(true, "Job status updated", jobDriveService.toggleJobStatus(id, authentication.getName())));
    }

    @DeleteMapping("/jobs/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteJob(
            @PathVariable Long id,
            Authentication authentication) {
        jobDriveService.deleteJobDrive(id, authentication.getName());
        return ResponseEntity.ok(new ApiResponse<>(true, "Job drive deleted successfully", null));
    }

    // ==================== APPLICATIONS ====================

    @GetMapping("/applications")
    public ResponseEntity<ApiResponse<List<JobApplicationResponse>>> getAllApplications() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Applications retrieved", adminService.getAllApplications()));
    }

    @PutMapping("/applications/{id}/status")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> updateApplicationStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(new ApiResponse<>(
                true, "Application status updated",
                jobApplicationService.updateApplicationStatus(id, body.get("status"))
        ));
    }

    @DeleteMapping("/applications/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteApplication(@PathVariable Long id) {
        adminService.deleteApplication(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Application deleted successfully", null));
    }
}
