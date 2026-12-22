package com.pavan.CampusPlacementAndRecruitmentPlatform.dto;

public class AiCandidateMatchResponse {
    private Long studentUserId;
    private String studentName;
    private String studentEmail;
    private String branch;
    private Double cgpa;
    private Integer graduationYear;
    private String skills;
    private String extractedSkills;
    private Double resumeAtsScore;
    private boolean eligible;
    private String eligibilityNote;
    private boolean alreadyApplied;
    private String applicationStatus;
    private Double aiMatchScore;
    private String aiFeedback;

    public AiCandidateMatchResponse(
            Long studentUserId, String studentName, String studentEmail,
            String branch, Double cgpa, Integer graduationYear,
            String skills, String extractedSkills, Double resumeAtsScore,
            boolean eligible, String eligibilityNote,
            boolean alreadyApplied, String applicationStatus,
            Double aiMatchScore, String aiFeedback) {
        this.studentUserId = studentUserId;
        this.studentName = studentName;
        this.studentEmail = studentEmail;
        this.branch = branch;
        this.cgpa = cgpa;
        this.graduationYear = graduationYear;
        this.skills = skills;
        this.extractedSkills = extractedSkills;
        this.resumeAtsScore = resumeAtsScore;
        this.eligible = eligible;
        this.eligibilityNote = eligibilityNote;
        this.alreadyApplied = alreadyApplied;
        this.applicationStatus = applicationStatus;
        this.aiMatchScore = aiMatchScore;
        this.aiFeedback = aiFeedback;
    }

    public Long getStudentUserId() { return studentUserId; }
    public String getStudentName() { return studentName; }
    public String getStudentEmail() { return studentEmail; }
    public String getBranch() { return branch; }
    public Double getCgpa() { return cgpa; }
    public Integer getGraduationYear() { return graduationYear; }
    public String getSkills() { return skills; }
    public String getExtractedSkills() { return extractedSkills; }
    public Double getResumeAtsScore() { return resumeAtsScore; }
    public boolean isEligible() { return eligible; }
    public String getEligibilityNote() { return eligibilityNote; }
    public boolean isAlreadyApplied() { return alreadyApplied; }
    public String getApplicationStatus() { return applicationStatus; }
    public Double getAiMatchScore() { return aiMatchScore; }
    public String getAiFeedback() { return aiFeedback; }
}
