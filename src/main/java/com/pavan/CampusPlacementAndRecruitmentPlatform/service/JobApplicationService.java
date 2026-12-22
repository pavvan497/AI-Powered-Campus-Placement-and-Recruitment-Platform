package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.AiCandidateMatchResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobApplicationResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobApplication;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobDrive;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.StudentProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.model.AiMatchResult;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.JobApplicationRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.JobDriveRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.StudentProfileRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class JobApplicationService {

    private static final Set<String> VALID_STATUSES = Set.of(
            "APPLIED", "SHORTLISTED", "INTERVIEW", "ACCEPTED", "REJECTED"
    );

    private final JobApplicationRepository jobApplicationRepository;
    private final JobDriveRepository jobDriveRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final AiService aiService;

    public JobApplicationService(JobApplicationRepository jobApplicationRepository,
                                 JobDriveRepository jobDriveRepository,
                                 StudentProfileRepository studentProfileRepository,
                                 UserRepository userRepository,
                                 AiService aiService) {
        this.jobApplicationRepository = jobApplicationRepository;
        this.jobDriveRepository = jobDriveRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.userRepository = userRepository;
        this.aiService = aiService;
    }

    public JobApplicationResponse applyForJob(String studentEmail, Long jobDriveId) {
        User student = userRepository.findByEmail(studentEmail)
                .orElseThrow(() -> new IllegalArgumentException("Student not found"));

        StudentProfile profile = studentProfileRepository.findByUser(student)
                .orElseThrow(() -> new IllegalArgumentException("Student profile not found. Please complete your profile first."));

        JobDrive jobDrive = jobDriveRepository.findById(jobDriveId)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));

        if (!jobDrive.isActive()) {
            throw new IllegalArgumentException("This job drive is no longer active.");
        }

        if (jobApplicationRepository.findByStudentAndJobDrive(student, jobDrive).isPresent()) {
            throw new IllegalArgumentException("You have already applied for this job.");
        }

        // --- RULE ENGINE: ELIGIBILITY CHECKS ---
        String eligibilityIssue = checkEligibility(profile, jobDrive);
        if (eligibilityIssue != null) {
            throw new IllegalArgumentException(eligibilityIssue);
        }

        // --- AI MATCHMAKING ---
        String combinedSkills = buildCandidateSkillSummary(profile);
        String jobContext = jobDrive.getTitle() + " - " + jobDrive.getRequiredSkills() + " - " + jobDrive.getDescription();

        AiMatchResult matchResult = aiService.matchStudentToJob(combinedSkills, jobContext);

        // --- SAVE APPLICATION ---
        JobApplication application = new JobApplication();
        application.setStudent(student);
        application.setJobDrive(jobDrive);
        application.setStatus("APPLIED");
        application.setApplicationDate(LocalDateTime.now());
        application.setAiMatchScore(matchResult.getMatchScore());
        application.setAiFeedback(matchResult.getFeedback());

        JobApplication saved = jobApplicationRepository.save(application);
        return mapToResponse(saved);
    }

    public JobApplicationResponse updateApplicationStatus(Long applicationId, String newStatus) {
        return updateApplicationStatus(applicationId, newStatus, null);
    }

    public JobApplicationResponse updateApplicationStatus(Long applicationId, String newStatus, String requesterEmail) {
        if (newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException("Status is required");
        }
        String normalized = newStatus.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid status. Must be one of: " + VALID_STATUSES);
        }

        JobApplication application = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found"));

        if (requesterEmail != null) {
            verifyJobOwnershipOrAdmin(application.getJobDrive(), requesterEmail);
        }

        application.setStatus(normalized);
        JobApplication saved = jobApplicationRepository.save(application);
        return mapToResponse(saved);
    }

    public List<AiCandidateMatchResponse> findMatchingCandidatesWithAi(Long jobDriveId, String requesterEmail) {
        JobDrive jobDrive = jobDriveRepository.findById(jobDriveId)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));

        if (requesterEmail != null) {
            verifyJobOwnershipOrAdmin(jobDrive, requesterEmail);
        }

        List<StudentProfile> profiles = studentProfileRepository.findAll();
        List<JobApplication> existingApps = jobApplicationRepository.findByJobDrive(jobDrive);

        Map<Long, JobApplication> appByStudentId = new HashMap<>();
        for (JobApplication app : existingApps) {
            appByStudentId.put(app.getStudent().getId(), app);
        }

        String jobContext = jobDrive.getTitle() + " - " +
                (jobDrive.getRequiredSkills() != null ? jobDrive.getRequiredSkills() : "") + " - " +
                jobDrive.getDescription();

        List<AiCandidateMatchResponse> results = new ArrayList<>();

        for (StudentProfile profile : profiles) {
            User student = profile.getUser();
            if (student == null || !"STUDENT".equalsIgnoreCase(student.getRole())) {
                continue;
            }

            String issue = checkEligibility(profile, jobDrive);
            boolean eligible = (issue == null);
            String note = eligible ? "Meets all drive eligibility criteria" : issue;

            JobApplication existingApp = appByStudentId.get(student.getId());
            boolean alreadyApplied = (existingApp != null);
            String appStatus = existingApp != null ? existingApp.getStatus() : null;

            Double matchScore;
            String aiFeedback;

            if (existingApp != null && existingApp.getAiMatchScore() != null) {
                matchScore = existingApp.getAiMatchScore();
                aiFeedback = existingApp.getAiFeedback();
            } else {
                String combinedSkills = buildCandidateSkillSummary(profile);
                if (combinedSkills.isBlank()) {
                    matchScore = 0.0;
                    aiFeedback = "Candidate has not uploaded a resume or listed skills yet.";
                } else if (!eligible) {
                    // Save Gemini quota by giving a quick deterministic score for ineligible profiles
                    matchScore = computeKeywordOverlapScore(combinedSkills, jobDrive.getRequiredSkills());
                    aiFeedback = "Ineligible for drive criteria (" + issue + "). Estimated skill overlap only.";
                } else {
                    try {
                        AiMatchResult matchResult = aiService.matchStudentToJob(combinedSkills, jobContext);
                        matchScore = matchResult.getMatchScore() != null ? matchResult.getMatchScore() : 0.0;
                        aiFeedback = matchResult.getFeedback();
                    } catch (Exception ex) {
                        matchScore = computeKeywordOverlapScore(combinedSkills, jobDrive.getRequiredSkills());
                        aiFeedback = "Estimated skill match (AI service temporarily busy): " + combinedSkills;
                    }
                }
            }

            results.add(new AiCandidateMatchResponse(
                    student.getId(),
                    student.getName(),
                    student.getEmail(),
                    profile.getBranch(),
                    profile.getCgpa(),
                    profile.getGraduationYear(),
                    profile.getSkills(),
                    profile.getExtractedSkills(),
                    profile.getResumeAtsScore(),
                    eligible,
                    note,
                    alreadyApplied,
                    appStatus,
                    matchScore,
                    aiFeedback
            ));
        }

        // Sort: eligible first, then highest AI match score descending
        results.sort((a, b) -> {
            if (a.isEligible() != b.isEligible()) {
                return Boolean.compare(b.isEligible(), a.isEligible());
            }
            return Double.compare(
                    b.getAiMatchScore() != null ? b.getAiMatchScore() : 0.0,
                    a.getAiMatchScore() != null ? a.getAiMatchScore() : 0.0
            );
        });

        return results;
    }

    private String checkEligibility(StudentProfile profile, JobDrive jobDrive) {
        if (jobDrive.getMinimumCgpa() != null) {
            if (profile.getCgpa() == null || profile.getCgpa() < jobDrive.getMinimumCgpa()) {
                return "Not eligible: CGPA is below the minimum required (" + jobDrive.getMinimumCgpa() + ")";
            }
        }
        if (jobDrive.getGraduationYear() != null) {
            if (profile.getGraduationYear() == null || !profile.getGraduationYear().equals(jobDrive.getGraduationYear())) {
                return "Not eligible: Graduation year mismatch (requires " + jobDrive.getGraduationYear() + ")";
            }
        }
        if (jobDrive.getEligibleBranches() != null && !jobDrive.getEligibleBranches().isBlank()) {
            if (profile.getBranch() == null || profile.getBranch().isBlank() ||
                    !jobDrive.getEligibleBranches().toLowerCase().contains(profile.getBranch().trim().toLowerCase())) {
                return "Not eligible: Branch (" + (profile.getBranch() != null ? profile.getBranch() : "unset") + ") not in " + jobDrive.getEligibleBranches();
            }
        }
        return null;
    }

    private String buildCandidateSkillSummary(StudentProfile profile) {
        String manual = profile.getSkills() != null ? profile.getSkills().trim() : "";
        String extracted = profile.getExtractedSkills() != null ? profile.getExtractedSkills().trim() : "";
        if (manual.isEmpty()) return extracted;
        if (extracted.isEmpty()) return manual;
        return manual + ", " + extracted;
    }

    private double computeKeywordOverlapScore(String candidateSkills, String requiredSkills) {
        if (requiredSkills == null || requiredSkills.isBlank() || candidateSkills.isBlank()) {
            return 25.0;
        }
        String candLower = candidateSkills.toLowerCase();
        String[] reqTokens = requiredSkills.toLowerCase().split("[,;\\s]+");
        long total = 0;
        long matched = 0;
        for (String tok : reqTokens) {
            String t = tok.trim();
            if (t.length() < 2) continue;
            total++;
            if (candLower.contains(t)) {
                matched++;
            }
        }
        if (total == 0) return 40.0;
        return Math.round((matched * 100.0 / total) * 10.0) / 10.0;
    }

    public List<JobApplicationResponse> getMyApplications(String studentEmail) {
        User student = userRepository.findByEmail(studentEmail)
                .orElseThrow(() -> new IllegalArgumentException("Student not found"));
        return jobApplicationRepository.findByStudent(student).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<JobApplicationResponse> getApplicationsForJob(Long jobDriveId, String requesterEmail) {
        JobDrive jobDrive = jobDriveRepository.findById(jobDriveId)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));
        if (requesterEmail != null) {
            verifyJobOwnershipOrAdmin(jobDrive, requesterEmail);
        }
        return jobApplicationRepository.findByJobDrive(jobDrive).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private void verifyJobOwnershipOrAdmin(JobDrive jobDrive, String requesterEmail) {
        User requester = userRepository.findByEmail(requesterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        boolean isAdmin = "ADMIN".equalsIgnoreCase(requester.getRole());
        boolean isOwner = jobDrive.getPostedBy() != null && jobDrive.getPostedBy().getId().equals(requester.getId());
        if (!isAdmin && !isOwner) {
            throw new SecurityException("Access denied: you can only view or manage your own job drives and applicants.");
        }
    }

    public JobApplicationResponse mapToResponse(JobApplication application) {
        return new JobApplicationResponse(
                application.getId(),
                application.getJobDrive().getId(),
                application.getJobDrive().getTitle(),
                application.getJobDrive().getCompany().getName(),
                application.getStudent().getName(),
                application.getStudent().getEmail(),
                application.getStatus(),
                application.getAiMatchScore(),
                application.getAiFeedback(),
                application.getApplicationDate()
        );
    }
}
