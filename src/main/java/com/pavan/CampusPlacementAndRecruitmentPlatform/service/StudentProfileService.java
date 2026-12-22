package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.StudentProfileRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.StudentProfileResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.StudentProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.StudentProfileRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class StudentProfileService {

    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;

    public StudentProfileService(
            StudentProfileRepository studentProfileRepository,
            UserRepository userRepository) {

        this.studentProfileRepository = studentProfileRepository;
        this.userRepository = userRepository;
    }

    public StudentProfile createProfile(
            String email,
            String phone,
            String branch,
            Double cgpa,
            Integer graduationYear,
            String skills) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (studentProfileRepository.findByUser(user).isPresent()) {
            throw new IllegalArgumentException("Profile already exists");
        }

        StudentProfile profile = new StudentProfile();
        profile.setUser(user);
        profile.setPhone(phone);
        profile.setBranch(branch);
        profile.setCgpa(cgpa);
        profile.setGraduationYear(graduationYear);
        profile.setSkills(skills);

        return studentProfileRepository.save(profile);
    }

    public StudentProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return studentProfileRepository.findByUser(user)
                .map(profile -> mapToResponse(profile, user))
                .orElse(null);
    }

    public StudentProfile getProfileEntity(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return studentProfileRepository.findByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("Profile not found. Please upload a resume or save your profile first."));
    }

    public StudentProfileResponse updateProfile(
            String email,
            StudentProfileRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        StudentProfile profile = studentProfileRepository.findByUser(user)
                .orElseGet(() -> {
                    StudentProfile p = new StudentProfile();
                    p.setUser(user);
                    return p;
                });

        profile.setPhone(request.getPhone());
        profile.setBranch(request.getBranch());
        profile.setCgpa(request.getCgpa());
        profile.setGraduationYear(request.getGraduationYear());
        profile.setSkills(request.getSkills());

        studentProfileRepository.save(profile);

        return mapToResponse(profile, user);
    }

    public StudentProfileResponse updateResumeAnalysis(
            String email,
            String fileName,
            Double atsScore,
            String extractedSkills,
            String aiFeedback,
            String resumeText) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        StudentProfile profile = studentProfileRepository.findByUser(user)
                .orElseGet(() -> {
                    StudentProfile p = new StudentProfile();
                    p.setUser(user);
                    return p;
                });

        profile.setResumeFileName(fileName);
        profile.setResumeAtsScore(atsScore);
        profile.setExtractedSkills(extractedSkills);
        profile.setAiFeedback(aiFeedback);
        profile.setResumeText(resumeText);

        studentProfileRepository.save(profile);

        return mapToResponse(profile, user);
    }

    private StudentProfileResponse mapToResponse(StudentProfile profile, User user) {
        return new StudentProfileResponse(
                profile.getId(),
                user.getName(),
                user.getEmail(),
                profile.getPhone(),
                profile.getBranch(),
                profile.getCgpa(),
                profile.getGraduationYear(),
                profile.getSkills(),
                profile.getResumeFileName(),
                profile.getResumeAtsScore(),
                profile.getExtractedSkills(),
                profile.getAiFeedback()
        );
    }
}
