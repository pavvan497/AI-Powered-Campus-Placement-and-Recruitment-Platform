package com.pavan.CampusPlacementAndRecruitmentPlatform.dto;

import java.time.LocalDateTime;
import java.util.List;

public class AdminDashboardResponse {

    private long totalStudents;
    private long placedStudents;
    private double placementRate;
    private long totalRecruiters;
    private long totalCompanies;
    private long totalActiveJobs;
    private long totalApplications;
    private List<JobApplicationResponse> recentApplications;
    private List<DeadlineSummary> upcomingDeadlines;
    private List<CompanySummary> topCompanies;
    private List<DepartmentStat> departmentStats;

    public AdminDashboardResponse(long totalStudents, long placedStudents, double placementRate,
                                  long totalRecruiters, long totalCompanies,
                                  long totalActiveJobs, long totalApplications,
                                  List<JobApplicationResponse> recentApplications,
                                  List<DeadlineSummary> upcomingDeadlines,
                                  List<CompanySummary> topCompanies,
                                  List<DepartmentStat> departmentStats) {
        this.totalStudents = totalStudents;
        this.placedStudents = placedStudents;
        this.placementRate = placementRate;
        this.totalRecruiters = totalRecruiters;
        this.totalCompanies = totalCompanies;
        this.totalActiveJobs = totalActiveJobs;
        this.totalApplications = totalApplications;
        this.recentApplications = recentApplications;
        this.upcomingDeadlines = upcomingDeadlines;
        this.topCompanies = topCompanies;
        this.departmentStats = departmentStats;
    }

    public long getTotalStudents() { return totalStudents; }
    public long getPlacedStudents() { return placedStudents; }
    public double getPlacementRate() { return placementRate; }
    public long getTotalRecruiters() { return totalRecruiters; }
    public long getTotalCompanies() { return totalCompanies; }
    public long getTotalActiveJobs() { return totalActiveJobs; }
    public long getTotalApplications() { return totalApplications; }
    public List<JobApplicationResponse> getRecentApplications() { return recentApplications; }
    public List<DeadlineSummary> getUpcomingDeadlines() { return upcomingDeadlines; }
    public List<CompanySummary> getTopCompanies() { return topCompanies; }
    public List<DepartmentStat> getDepartmentStats() { return departmentStats; }

    public static class DeadlineSummary {
        private Long jobId;
        private String title;
        private String companyName;
        private long applicantCount;
        private LocalDateTime deadline;
        private long daysLeft;
        private String urgency;

        public DeadlineSummary(Long jobId, String title, String companyName, long applicantCount,
                               LocalDateTime deadline, long daysLeft, String urgency) {
            this.jobId = jobId;
            this.title = title;
            this.companyName = companyName;
            this.applicantCount = applicantCount;
            this.deadline = deadline;
            this.daysLeft = daysLeft;
            this.urgency = urgency;
        }

        public Long getJobId() { return jobId; }
        public String getTitle() { return title; }
        public String getCompanyName() { return companyName; }
        public long getApplicantCount() { return applicantCount; }
        public LocalDateTime getDeadline() { return deadline; }
        public long getDaysLeft() { return daysLeft; }
        public String getUrgency() { return urgency; }
    }

    public static class CompanySummary {
        private Long companyId;
        private String companyName;
        private String industry;
        private long activeDrives;
        private long totalApplications;
        private long hiredCount;
        private String samplePackage;

        public CompanySummary(Long companyId, String companyName, String industry, long activeDrives,
                              long totalApplications, long hiredCount, String samplePackage) {
            this.companyId = companyId;
            this.companyName = companyName;
            this.industry = industry;
            this.activeDrives = activeDrives;
            this.totalApplications = totalApplications;
            this.hiredCount = hiredCount;
            this.samplePackage = samplePackage;
        }

        public Long getCompanyId() { return companyId; }
        public String getCompanyName() { return companyName; }
        public String getIndustry() { return industry; }
        public long getActiveDrives() { return activeDrives; }
        public long getTotalApplications() { return totalApplications; }
        public long getHiredCount() { return hiredCount; }
        public String getSamplePackage() { return samplePackage; }
    }

    public static class DepartmentStat {
        private String branch;
        private long totalStudents;
        private long placedStudents;
        private double placementRate;

        public DepartmentStat(String branch, long totalStudents, long placedStudents, double placementRate) {
            this.branch = branch;
            this.totalStudents = totalStudents;
            this.placedStudents = placedStudents;
            this.placementRate = placementRate;
        }

        public String getBranch() { return branch; }
        public long getTotalStudents() { return totalStudents; }
        public long getPlacedStudents() { return placedStudents; }
        public double getPlacementRate() { return placementRate; }
    }
}
