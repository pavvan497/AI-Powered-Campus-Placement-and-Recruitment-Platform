package com.pavan.CampusPlacementAndRecruitmentPlatform.repository;

import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobDrive;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobDriveRepository extends JpaRepository<JobDrive, Long> {
    List<JobDrive> findByIsActiveTrue();
    List<JobDrive> findByPostedBy(User postedBy);
    List<JobDrive> findByCompanyId(Long companyId);
    long countByIsActiveTrue();
}
