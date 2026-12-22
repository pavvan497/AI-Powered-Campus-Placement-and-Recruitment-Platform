package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.RecruiterProfileRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.RecruiterProfileResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.Company;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.RecruiterProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.CompanyRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.RecruiterProfileRepository;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class RecruiterProfileService {

    private final RecruiterProfileRepository recruiterProfileRepository;
    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;

    public RecruiterProfileService(RecruiterProfileRepository recruiterProfileRepository,
                                   UserRepository userRepository,
                                   CompanyRepository companyRepository) {
        this.recruiterProfileRepository = recruiterProfileRepository;
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
    }

    public RecruiterProfileResponse createProfile(String email, RecruiterProfileRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (recruiterProfileRepository.findByUser(user).isPresent()) {
            throw new IllegalArgumentException("Recruiter profile already exists");
        }

        Company company = companyRepository.findById(request.getCompanyId())
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        RecruiterProfile profile = new RecruiterProfile();
        profile.setUser(user);
        profile.setCompany(company);
        profile.setDesignation(request.getDesignation());
        profile.setPhone(request.getPhone());

        RecruiterProfile saved = recruiterProfileRepository.save(profile);
        return mapToResponse(saved, user, company);
    }

    public RecruiterProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return recruiterProfileRepository.findByUser(user)
                .map(profile -> mapToResponse(profile, user, profile.getCompany()))
                .orElse(null);
    }

    public RecruiterProfileResponse updateProfile(String email, RecruiterProfileRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        RecruiterProfile profile = recruiterProfileRepository.findByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("Recruiter profile not found"));

        Company company = companyRepository.findById(request.getCompanyId())
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        profile.setDesignation(request.getDesignation());
        profile.setPhone(request.getPhone());
        profile.setCompany(company);

        RecruiterProfile saved = recruiterProfileRepository.save(profile);
        return mapToResponse(saved, user, company);
    }

    private RecruiterProfileResponse mapToResponse(RecruiterProfile profile, User user, Company company) {
        return new RecruiterProfileResponse(
                profile.getId(),
                user.getName(),
                user.getEmail(),
                profile.getDesignation(),
                profile.getPhone(),
                company != null ? company.getName() : null,
                company != null ? company.getId() : null
        );
    }
}
