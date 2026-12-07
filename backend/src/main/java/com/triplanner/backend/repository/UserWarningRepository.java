package com.triplanner.backend.repository;

import com.triplanner.backend.domain.UserWarning;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserWarningRepository extends JpaRepository<UserWarning, Long> {

    long countByUser_UserId(Long userId);

    // 내가 받은 경고 (최근 것부터)
    List<UserWarning> findByUser_UserIdOrderByCreatedAtDesc(Long userId);

    // 관리자 회원 목록용: [userId, 경고 수]
    @Query("select w.user.userId, count(w) from UserWarning w group by w.user.userId")
    List<Object[]> countWarningsByUser();

    // 회원 파기용
    @Modifying
    @Query("delete from UserWarning w where w.user.userId = :userId")
    int deleteAllOfUser(@Param("userId") Long userId);
}
