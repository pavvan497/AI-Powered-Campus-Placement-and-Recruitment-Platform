package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.*;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.*;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final RecruiterProfileRepository recruiterProfileRepository;
    private final CompanyRepository companyRepository;
    private final JobDriveRepository jobDriveRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JobApplicationService jobApplicationService;
    private final JobDriveService jobDriveService;

    public AdminService(UserRepository userRepository,
                        StudentProfileRepository studentProfileRepository,
                        RecruiterProfileRepository recruiterProfileRepository,
                        CompanyRepository companyRepository,
                        JobDriveRepository jobDriveRepository,
                        JobApplicationRepository jobApplicationRepository,
                        PasswordEncoder passwordEncoder,
                        JobApplicationService jobApplicationService,
                        JobDriveService jobDriveService) {
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.companyRepository = companyRepository;
        this.jobDriveRepository = jobDriveRepository;
        this.jobApplicationRepository = jobApplicationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jobApplicationService = jobApplicationService;
        this.jobDriveService = jobDriveService;
    }

    public AdminDashboardResponse getDashboardStats() {
        long students = userRepository.countByRole("STUDENT");
        long recruiters = userRepository.countByRole("RECRUITER");
        long companies = companyRepository.count();
        long activeJobs = jobDriveRepository.countByIsActiveTrue();
        long applications = jobApplicationRepository.count();

        List<JobApplication> allApps = jobApplicationRepository.findAll();
        List<JobDrive> allJobs = jobDriveRepository.findAll();
        List<Company> allCompanies = companyRepository.findAll();
        List<StudentProfile> allStudentProfiles = studentProfileRepository.findAll();

        // Count distinct placed students (status = ACCEPTED)
        Set<Long> placedStudentIds = allApps.stream()
                .filter(a -> "ACCEPTED".equalsIgnoreCase(a.getStatus()))
                .map(a -> a.getStudent().getId())
                .collect(Collectors.toSet());

        long placedCount = placedStudentIds.size();
        double placementRate = students > 0 ? Math.round((placedCount * 1000.0 / students)) / 10.0 : 0.0;

        // Recent applications (top 10)
        List<JobApplicationResponse> recentApplications = allApps.stream()
                .sorted((a, b) -> {
                    LocalDateTime da = a.getApplicationDate();
                    LocalDateTime db = b.getApplicationDate();
                    if (da == null && db == null) return 0;
                    if (da == null) return 1;
                    if (db == null) return -1;
                    return db.compareTo(da);
                })
                .limit(10)
                .map(jobApplicationService::mapToResponse)
                .collect(Collectors.toList());

        // Upcoming Deadlines (active drives sorted by deadline)
        LocalDateTime now = LocalDateTime.now();
        Map<Long, Long> appCountsByJob = allApps.stream()
                .collect(Collectors.groupingBy(a -> a.getJobDrive().getId(), Collectors.counting()));

        List<AdminDashboardResponse.DeadlineSummary> upcomingDeadlines = allJobs.stream()
                .filter(JobDrive::isActive)
                .sorted((a, b) -> {
                    if (a.getDeadline() == null && b.getDeadline() == null) return 0;
                    if (a.getDeadline() == null) return 1;
                    if (b.getDeadline() == null) return -1;
                    return a.getDeadline().compareTo(b.getDeadline());
                })
                .limit(5)
                .map(job -> {
                    long daysLeft = job.getDeadline() != null
                            ? Math.max(0, ChronoUnit.DAYS.between(now, job.getDeadline()))
                            : 30;
                    String urgency = daysLeft <= 3 ? "Urgent" : (daysLeft <= 10 ? "Upcoming" : "Open");
                    return new AdminDashboardResponse.DeadlineSummary(
                            job.getId(),
                            job.getTitle(),
                            job.getCompany().getName(),
                            appCountsByJob.getOrDefault(job.getId(), 0L),
                            job.getDeadline(),
                            daysLeft,
                            urgency
                    );
                })
                .collect(Collectors.toList());

        // Top Companies
        List<AdminDashboardResponse.CompanySummary> topCompanies = allCompanies.stream()
                .map(comp -> {
                    List<JobDrive> compDrives = allJobs.stream()
                            .filter(j -> j.getCompany().getId().equals(comp.getId()))
                            .collect(Collectors.toList());
                    long compActiveDrives = compDrives.stream().filter(JobDrive::isActive).count();
                    Set<Long> compDriveIds = compDrives.stream().map(JobDrive::getId).collect(Collectors.toSet());
                    long compApps = allApps.stream().filter(a -> compDriveIds.contains(a.getJobDrive().getId())).count();
                    long hired = allApps.stream()
                            .filter(a -> compDriveIds.contains(a.getJobDrive().getId()) && "ACCEPTED".equalsIgnoreCase(a.getStatus()))
                            .count();
                    String pkg = compDrives.stream()
                            .map(JobDrive::getPackageDetails)
                            .filter(p -> p != null && !p.isBlank())
                            .findFirst()
                            .orElse("Competitive");
                    return new AdminDashboardResponse.CompanySummary(
                            comp.getId(), comp.getName(), comp.getIndustry(),
                            compActiveDrives, compApps, hired, pkg
                    );
                })
                .sorted((a, b) -> Long.compare(
                        b.getHiredCount() * 100 + b.getTotalApplications() + b.getActiveDrives(),
                        a.getHiredCount() * 100 + a.getTotalApplications() + a.getActiveDrives()))
                .limit(5)
                .collect(Collectors.toList());

        // Department / Branch stats
        Map<String, List<StudentProfile>> byBranch = allStudentProfiles.stream()
                .collect(Collectors.groupingBy(p ->
                        (p.getBranch() != null && !p.getBranch().isBlank()) ? p.getBranch().trim().toUpperCase() : "UNASSIGNED"
                ));

        List<AdminDashboardResponse.DepartmentStat> departmentStats = byBranch.entrySet().stream()
                .map(entry -> {
                    String branch = entry.getKey();
                    long total = entry.getValue().size();
                    long placed = entry.getValue().stream()
                            .filter(p -> p.getUser() != null && placedStudentIds.contains(p.getUser().getId()))
                            .count();
                    double rate = total > 0 ? Math.round((placed * 1000.0 / total)) / 10.0 : 0.0;
                    return new AdminDashboardResponse.DepartmentStat(branch, total, placed, rate);
                })
                .sorted(Comparator.comparingDouble(AdminDashboardResponse.DepartmentStat::getPlacementRate))
                .collect(Collectors.toList());

        return new AdminDashboardResponse(
                students,
                placedCount,
                placementRate,
                recruiters,
                companies,
                activeJobs,
                applications,
                recentApplications,
                upcomingDeadlines,
                topCompanies,
                departmentStats
        );
    }

    // ==================== STUDENTS CRUD ====================

    public List<AdminStudentDto> getAllStudents() {
        List<User> studentUsers = userRepository.findByRole("STUDENT");
        List<JobApplication> allApps = jobApplicationRepository.findAll();

        Map<Long, List<JobApplication>> appsByStudent = allApps.stream()
                .collect(Collectors.groupingBy(a -> a.getStudent().getId()));

        return studentUsers.stream().map(u -> {
            Optional<StudentProfile> opt = studentProfileRepository.findByUser(u);
            StudentProfile p = opt.orElse(null);
            List<JobApplication> uApps = appsByStudent.getOrDefault(u.getId(), List.of());
            boolean placed = uApps.stream().anyMatch(a -> "ACCEPTED".equalsIgnoreCase(a.getStatus()));

            return new AdminStudentDto(
                    u.getId(),
                    p != null ? p.getId() : null,
                    u.getName(),
                    u.getEmail(),
                    p != null ? p.getPhone() : null,
                    p != null ? p.getBranch() : null,
                    p != null ? p.getCgpa() : null,
                    p != null ? p.getGraduationYear() : null,
                    p != null ? p.getSkills() : null,
                    p != null ? p.getResumeFileName() : null,
                    p != null ? p.getResumeAtsScore() : null,
                    p != null ? p.getExtractedSkills() : null,
                    p != null ? p.getAiFeedback() : null,
                    uApps.size(),
                    placed
            );
        }).collect(Collectors.toList());
    }

    @Transactional
    public AdminStudentDto createStudent(AdminStudentDto req) {
        if (req.getEmail() == null || req.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.findByEmail(email).isPresent()) {
            throw new IllegalArgumentException("A user with email " + email + " already exists.");
        }

        User user = new User();
        user.setName(req.getName() != null ? req.getName().trim() : "Student");
        user.setEmail(email);
        String rawPass = (req.getPassword() != null && !req.getPassword().isBlank()) ? req.getPassword() : "Student@123";
        user.setPassword(passwordEncoder.encode(rawPass));
        user.setRole("STUDENT");
        User savedUser = userRepository.save(user);

        StudentProfile profile = new StudentProfile();
        profile.setUser(savedUser);
        profile.setPhone(req.getPhone());
        profile.setBranch(req.getBranch());
        profile.setCgpa(req.getCgpa());
        profile.setGraduationYear(req.getGraduationYear());
        profile.setSkills(req.getSkills());
        StudentProfile savedProfile = studentProfileRepository.save(profile);

        return new AdminStudentDto(
                savedUser.getId(), savedProfile.getId(), savedUser.getName(), savedUser.getEmail(),
                savedProfile.getPhone(), savedProfile.getBranch(), savedProfile.getCgpa(),
                savedProfile.getGraduationYear(), savedProfile.getSkills(),
                null, null, null, null, 0, false
        );
    }

    @Transactional
    public AdminStudentDto updateStudent(Long userId, AdminStudentDto req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Student user not found"));

        if (req.getName() != null && !req.getName().isBlank()) {
            user.setName(req.getName().trim());
        }
        if (req.getEmail() != null && !req.getEmail().isBlank()) {
            String newEmail = req.getEmail().trim().toLowerCase();
            Optional<User> existing = userRepository.findByEmail(newEmail);
            if (existing.isPresent() && !existing.get().getId().equals(userId)) {
                throw new IllegalArgumentException("Another user already uses email " + newEmail);
            }
            user.setEmail(newEmail);
        }
        if (req.getPassword() != null && !req.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(req.getPassword()));
        }
        userRepository.save(user);

        StudentProfile profile = studentProfileRepository.findByUser(user)
                .orElseGet(() -> {
                    StudentProfile p = new StudentProfile();
                    p.setUser(user);
                    return p;
                });

        profile.setPhone(req.getPhone());
        profile.setBranch(req.getBranch());
        profile.setCgpa(req.getCgpa());
        profile.setGraduationYear(req.getGraduationYear());
        profile.setSkills(req.getSkills());
        StudentProfile savedProfile = studentProfileRepository.save(profile);

        List<JobApplication> apps = jobApplicationRepository.findByStudent(user);
        boolean placed = apps.stream().anyMatch(a -> "ACCEPTED".equalsIgnoreCase(a.getStatus()));

        return new AdminStudentDto(
                user.getId(), savedProfile.getId(), user.getName(), user.getEmail(),
                savedProfile.getPhone(), savedProfile.getBranch(), savedProfile.getCgpa(),
                savedProfile.getGraduationYear(), savedProfile.getSkills(),
                savedProfile.getResumeFileName(), savedProfile.getResumeAtsScore(),
                savedProfile.getExtractedSkills(), savedProfile.getAiFeedback(),
                apps.size(), placed
        );
    }

    @Transactional
    public void deleteStudent(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Student user not found"));
        List<JobApplication> apps = jobApplicationRepository.findByStudent(user);
        jobApplicationRepository.deleteAll(apps);
        studentProfileRepository.findByUser(user).ifPresent(studentProfileRepository::delete);
        userRepository.delete(user);
    }

    // ==================== COMPANIES CRUD ====================

    public List<CompanyResponse> getAllCompanies() {
        return companyRepository.findAll().stream()
                .map(c -> new CompanyResponse(c.getId(), c.getName(), c.getDescription(), c.getWebsite(), c.getIndustry()))
                .collect(Collectors.toList());
    }

    public CompanyResponse updateCompany(Long id, CompanyRequest request) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        if (request.getName() != null && !request.getName().isBlank()) {
            Optional<Company> existing = companyRepository.findByName(request.getName().trim());
            if (existing.isPresent() && !existing.get().getId().equals(id)) {
                throw new IllegalArgumentException("Another company already uses this name.");
            }
            company.setName(request.getName().trim());
        }
        company.setIndustry(request.getIndustry());
        company.setWebsite(request.getWebsite());
        company.setDescription(request.getDescription());

        Company saved = companyRepository.save(company);
        return new CompanyResponse(saved.getId(), saved.getName(), saved.getDescription(), saved.getWebsite(), saved.getIndustry());
    }

    @Transactional
    public void deleteCompany(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        List<JobDrive> drives = jobDriveRepository.findByCompanyId(id);
        for (JobDrive drive : drives) {
            List<JobApplication> apps = jobApplicationRepository.findByJobDrive(drive);
            jobApplicationRepository.deleteAll(apps);
        }
        jobDriveRepository.deleteAll(drives);

        List<RecruiterProfile> recruiters = recruiterProfileRepository.findByCompanyId(id);
        recruiterProfileRepository.deleteAll(recruiters);

        companyRepository.delete(company);
    }

    // ==================== RECRUITERS CRUD ====================

    public List<RecruiterProfileResponse> getAllRecruiters() {
        List<User> recruiterUsers = userRepository.findByRole("RECRUITER");
        return recruiterUsers.stream().map(u -> {
            Optional<RecruiterProfile> opt = recruiterProfileRepository.findByUser(u);
            if (opt.isPresent()) {
                RecruiterProfile rp = opt.get();
                return new RecruiterProfileResponse(
                        rp.getId(), u.getName(), u.getEmail(), rp.getDesignation(), rp.getPhone(),
                        rp.getCompany() != null ? rp.getCompany().getName() : "Unassigned",
                        rp.getCompany() != null ? rp.getCompany().getId() : null
                );
            }
            return new RecruiterProfileResponse(u.getId(), u.getName(), u.getEmail(), "Not Configured", "-", "No Company", null);
        }).collect(Collectors.toList());
    }

    @Transactional
    public void deleteRecruiterByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Recruiter not found"));
        List<JobDrive> drives = jobDriveRepository.findByPostedBy(user);
        for (JobDrive drive : drives) {
            jobApplicationRepository.deleteAll(jobApplicationRepository.findByJobDrive(drive));
        }
        jobDriveRepository.deleteAll(drives);
        recruiterProfileRepository.findByUser(user).ifPresent(recruiterProfileRepository::delete);
        userRepository.delete(user);
    }

    // ==================== JOB DRIVES & APPLICATIONS CRUD ====================

    public List<JobDriveResponse> getAllJobs() {
        return jobDriveRepository.findAll().stream()
                .map(jobDriveService::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public JobDriveResponse createJobAsAdmin(Long companyId, JobDriveRequest request, String adminEmail) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found"));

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
        job.setCompany(company);
        job.setPostedBy(admin);
        job.setActive(true);

        return jobDriveService.mapToResponse(jobDriveRepository.save(job));
    }

    public JobDriveResponse updateJobAsAdmin(Long jobId, JobDriveRequest request) {
        JobDrive job = jobDriveRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job Drive not found"));

        if (request.getTitle() != null && !request.getTitle().isBlank()) job.setTitle(request.getTitle());
        if (request.getDescription() != null && !request.getDescription().isBlank()) job.setDescription(request.getDescription());
        job.setPackageDetails(request.getPackageDetails());
        job.setLocation(request.getLocation());
        job.setMinimumCgpa(request.getMinimumCgpa());
        job.setEligibleBranches(request.getEligibleBranches());
        job.setGraduationYear(request.getGraduationYear());
        job.setRequiredSkills(request.getRequiredSkills());
        job.setDeadline(request.getDeadline());

        return jobDriveService.mapToResponse(jobDriveRepository.save(job));
    }

    public List<JobApplicationResponse> getAllApplications() {
        return jobApplicationRepository.findAll().stream()
                .sorted((a, b) -> {
                    LocalDateTime da = a.getApplicationDate();
                    LocalDateTime db = b.getApplicationDate();
                    if (da == null && db == null) return 0;
                    if (da == null) return 1;
                    if (db == null) return -1;
                    return db.compareTo(da);
                })
                .map(jobApplicationService::mapToResponse)
                .collect(Collectors.toList());
    }

    public void deleteApplication(Long applicationId) {
        if (!jobApplicationRepository.existsById(applicationId)) {
            throw new IllegalArgumentException("Application not found");
        }
        jobApplicationRepository.deleteById(applicationId);
    }
}
