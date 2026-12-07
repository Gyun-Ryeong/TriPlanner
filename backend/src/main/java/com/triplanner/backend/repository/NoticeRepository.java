package com.triplanner.backend.repository;

import com.triplanner.backend.domain.Notice;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoticeRepository extends JpaRepository<Notice, Long> {

    // 최근 게시일부터, 같은 날이면 나중에 쓴 것부터
    List<Notice> findAllByOrderByNoticeDateDescNoticeIdDesc();
}
