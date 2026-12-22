package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobDriveRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.JobDriveResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobApplication;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobDrive;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.RecruiterProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.JobApplicationRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.JobDriveRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.RecruiterProfileRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class JobDriveService {

    private final JobDriveRepository jobDriveRepository;
    private final UserRepository userRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final JobApplicationRepository jobApplicationRepository;

    public JobDriveService(JobDriveRepository jobDriveRepository,
                           UserRepository userRepository,
                           RecruiterProfileRepository recruiterProfileRepository,
                           JobApplicationRepository jobApplicationRepository) {
        this.jobDriveRepository = jobDriveRepository;
        this.userRepository = userRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.jobApplicationRepository = jobApplicationRepository;
    }

    public JobDriveResponse createJobDrive(String recruiterEmail, JobDriveRequest request) {
        User user = userRepository.findByEmail(recruiterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        RecruiterProfile profile = recruiterProfileRepository.findByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("Recruiter profile not found. Please create a profile first."));

        JobDrive job = new JobDrive();
        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setPackageDetails(request.getPackageDetails());
        job.setLocation(request.getLocation());
        job.setMinimumCgpa(request.getMinimumCgpa());
        job.setEligibleBranches(request.getEligibleBranches());
        job.setGraduationYear(request.getGraduationYear());
        job.setRequiredSkills(request.getRequiredSkills());
        job.setDeadline(request.getDeadline());

        job.setCompany(profile.getCompany());
        job.setPostedBy(user);

        JobDrive savedJob = jobDriveRepository.save(job);
        return mapToResponse(savedJob);
    }

    public List<JobDriveResponse> getAllActiveJobs() {
        return jobDriveRepository.findByIsActiveTrue().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<JobDriveResponse> getJobsByRecruiter(String recruiterEmail) {
        User user = userRepository.findByEmail(recruiterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return jobDriveRepository.findByPostedBy(user).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public JobDriveResponse getJobDriveById(Long id) {
        JobDrive job = jobDriveRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));
        return mapToResponse(job);
    }

    public JobDriveResponse toggleJobStatus(Long id, String requesterEmail) {
        JobDrive job = jobDriveRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));
        User requester = userRepository.findByEmail(requesterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(requester.getRole());
        boolean isOwner = job.getPostedBy() != null && job.getPostedBy().getId().equals(requester.getId());
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("You do not have permission to modify this job drive.");
        }

        job.setActive(!job.isActive());
        return mapToResponse(jobDriveRepository.save(job));
    }

    @Transactional
    public void deleteJobDrive(Long id, String requesterEmail) {
        JobDrive job = jobDriveRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));
        User requester = userRepository.findByEmail(requesterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        boolean isAdmin = "ADMIN".equalsIgnoreCase(requester.getRole());
        boolean isOwner = job.getPostedBy() != null && job.getPostedBy().getId().equals(requester.getId());
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("You do not have permission to delete this job drive.");
        }

        List<JobApplication> apps = jobApplicationRepository.findByJobDrive(job);
        jobApplicationRepository.deleteAll(apps);
        jobDriveRepository.delete(job);
    }

    public JobDriveResponse mapToResponse(JobDrive job) {
        return new JobDriveResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getPackageDetails(),
                job.getLocation(),
                job.getCompany().getName(),
                job.getMinimumCgpa(),
                job.getEligibleBranches(),
                job.getGraduationYear(),
                job.getRequiredSkills(),
                job.getDeadline(),
                job.isActive()
        );
    }
}
