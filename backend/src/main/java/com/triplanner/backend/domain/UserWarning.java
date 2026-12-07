package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

// 관리자가 회원에게 준 경고 한 건. 경고가 ModerationService.WARNING_LIMIT 번 쌓이면 강제 탈퇴된다.
// 회원이 파기될 때 함께 삭제한다 (WithdrawalService.purgeExpired)
@Entity
@Table(name = "user_warning")
public class UserWarning {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "warning_id")
    private Long warningId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // 회원에게 그대로 보이는 경고 사유
    @Column(name = "reason", length = 200, nullable = false)
    private String reason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected UserWarning() {
    }

    public UserWarning(User user, String reason) {
        this.user = user;
        this.reason = reason;
        this.createdAt = LocalDateTime.now();
    }

    public Long getWarningId() {
        return warningId;
    }

    public User getUser() {
        return user;
    }

    public String getReason() {
        return reason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
