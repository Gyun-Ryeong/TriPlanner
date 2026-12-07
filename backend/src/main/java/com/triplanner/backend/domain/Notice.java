package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

// 공지사항. 관리자가 공지사항 화면에서 쓰고 고친다. body 의 빈 줄은 문단 구분
@Entity
@Table(name = "notice")
public class Notice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notice_id")
    private Long noticeId;

    @Column(name = "title", length = 100, nullable = false)
    private String title;

    @Column(name = "body", columnDefinition = "TEXT", nullable = false)
    private String body;

    // 화면에 보이는 게시일 (관리자가 고칠 수 있다)
    @Column(name = "notice_date", nullable = false)
    private LocalDate noticeDate;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Notice() {
    }

    public Notice(String title, String body, LocalDate noticeDate) {
        update(title, body, noticeDate);
    }

    public void update(String title, String body, LocalDate noticeDate) {
        this.title = title;
        this.body = body;
        this.noticeDate = noticeDate;
        this.updatedAt = LocalDateTime.now();
    }

    public Long getNoticeId() {
        return noticeId;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public LocalDate getNoticeDate() {
        return noticeDate;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
