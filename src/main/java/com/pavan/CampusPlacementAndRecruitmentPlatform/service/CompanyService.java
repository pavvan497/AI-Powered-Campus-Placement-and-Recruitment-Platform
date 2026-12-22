package com.pavan.CampusPlacementAndRecruitmentPlatform.service;

import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.CompanyRequest;
import com.pavan.CampusPlacementAndRecruitmentPlatform.dto.CompanyResponse;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.Company;
import com.pavan.CampusPlacementAndRecruitmentPlatform.repository.CompanyRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;

    public CompanyService(CompanyRepository companyRepository) {
        this.companyRepository = companyRepository;
    }

    public CompanyResponse createCompany(CompanyRequest request) {
        String cleanName = request.getName() != null ? request.getName().trim() : "";
        if (companyRepository.findByName(cleanName).isPresent()) {
            throw new IllegalArgumentException("Company with name '" + cleanName + "' already exists");
        }

        Company company = new Company();
        company.setName(cleanName);
        company.setDescription(request.getDescription());
        company.setWebsite(request.getWebsite());
        company.setIndustry(request.getIndustry());

        Company saved = companyRepository.save(company);
        return mapToResponse(saved);
    }

    public List<CompanyResponse> getAllCompanies() {
        return companyRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public CompanyResponse getCompanyById(Long id) {
        Company company = companyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));
        return mapToResponse(company);
    }

    private CompanyResponse mapToResponse(Company company) {
        return new CompanyResponse(
                company.getId(),
                company.getName(),
                company.getDescription(),
                company.getWebsite(),
                company.getIndustry()
        );
    }
}
