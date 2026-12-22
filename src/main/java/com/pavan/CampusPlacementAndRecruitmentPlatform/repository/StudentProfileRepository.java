package com.pavan.CampusPlacementAndRecruitmentPlatform.repository;

import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.StudentProfile;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StudentProfileRepository
        extends JpaRepository<StudentProfile, Long> {

    Optional<StudentProfile> findByUser(User user);
}