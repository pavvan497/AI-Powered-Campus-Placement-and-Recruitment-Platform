package com.pavan.CampusPlacementAndRecruitmentPlatform.repository;

import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.RecruiterProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RecruiterProfileRepository extends JpaRepository<RecruiterProfile, Long> {
    Optional<RecruiterProfile> findByUser(User user);
    List<RecruiterProfile> findByCompanyId(Long companyId);
}
