package com.pavan.CampusPlacementAndRecruitmentPlatform.dto;

public class AdminStudentDto {
    private Long userId;
    private Long profileId;
    private String name;
    private String email;
    private String password;
    private String phone;
    private String branch;
    private Double cgpa;
    private Integer graduationYear;
    private String skills;
    private String resumeFileName;
    private Double resumeAtsScore;
    private String extractedSkills;
    private String aiFeedback;
    private long applicationsCount;
    private boolean placed;

    public AdminStudentDto() {}

    public AdminStudentDto(Long userId, Long profileId, String name, String email, String phone,
                           String branch, Double cgpa, Integer graduationYear, String skills,
                           String resumeFileName, Double resumeAtsScore, String extractedSkills,
                           String aiFeedback, long applicationsCount, boolean placed) {
        this.userId = userId;
        this.profileId = profileId;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.branch = branch;
        this.cgpa = cgpa;
        this.graduationYear = graduationYear;
        this.skills = skills;
        this.resumeFileName = resumeFileName;
        this.resumeAtsScore = resumeAtsScore;
        this.extractedSkills = extractedSkills;
        this.aiFeedback = aiFeedback;
        this.applicationsCount = applicationsCount;
        this.placed = placed;
    }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getProfileId() { return profileId; }
    public void setProfileId(Long profileId) { this.profileId = profileId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public Double getCgpa() { return cgpa; }
    public void setCgpa(Double cgpa) { this.cgpa = cgpa; }
    public Integer getGraduationYear() { return graduationYear; }
    public void setGraduationYear(Integer graduationYear) { this.graduationYear = graduationYear; }
    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }
    public String getResumeFileName() { return resumeFileName; }
    public void setResumeFileName(String resumeFileName) { this.resumeFileName = resumeFileName; }
    public Double getResumeAtsScore() { return resumeAtsScore; }
    public void setResumeAtsScore(Double resumeAtsScore) { this.resumeAtsScore = resumeAtsScore; }
    public String getExtractedSkills() { return extractedSkills; }
    public void setExtractedSkills(String extractedSkills) { this.extractedSkills = extractedSkills; }
    public String getAiFeedback() { return aiFeedback; }
    public void setAiFeedback(String aiFeedback) { this.aiFeedback = aiFeedback; }
    public long getApplicationsCount() { return applicationsCount; }
    public void setApplicationsCount(long applicationsCount) { this.applicationsCount = applicationsCount; }
    public boolean isPlaced() { return placed; }
    public void setPlaced(boolean placed) { this.placed = placed; }
}
