package com.pavan.CampusPlacementAndRecruitmentPlatform.repository;

import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobApplication;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.JobDrive;
import com.pavan.CampusPlacementAndRecruitmentPlatform.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByStudent(User student);
    List<JobApplication> findByJobDrive(JobDrive jobDrive);
    List<JobApplication> findByJobDriveId(Long jobDriveId);
    Optional<JobApplication> findByStudentAndJobDrive(User student, JobDrive jobDrive);
    long countByStatus(String status);
}
