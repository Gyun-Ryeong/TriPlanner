package com.triplanner.backend.repository;

import com.triplanner.backend.domain.Inquiry;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {

    // 게시판: 최근 것부터. 가린 닉네임을 만들려고 작성자를 함께 읽는다
    @EntityGraph(attributePaths = "user")
    List<Inquiry> findAllByOrderByCreatedAtDesc();


    // 회원 파기용
    @Modifying
    @Query("delete from Inquiry i where i.user.userId = :userId")
    int deleteAllOfUser(@Param("userId") Long userId);
}
