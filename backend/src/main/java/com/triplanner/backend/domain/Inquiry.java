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

// 고객 문의 (문의하기 화면). 관리자가 답변을 저장하면 답변 완료가 된다.
// 회원이 탈퇴 후 파기될 때 함께 삭제한다 (WithdrawalService.purgeExpired)
@Entity
@Table(name = "inquiry")
public class Inquiry {

    public static final String STATUS_WAITING = "WAITING";
    public static final String STATUS_ANSWERED = "ANSWERED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "inquiry_id")
    private Long inquiryId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // 문의 유형: 서비스 이용 / 오류 신고 / 개인정보 / 제안·기타
    @Column(name = "topic", length = 20, nullable = false)
    private String topic;

    @Column(name = "title", length = 80, nullable = false)
    private String title;

    @Column(name = "content", columnDefinition = "TEXT", nullable = false)
    private String content;

    // 비공개 문의: 게시판에는 제목·내용·답변을 숨기고, 작성자가 비밀번호를 넣어야 열린다 (관리자는 항상 볼 수 있다)
    @Column(name = "is_private", nullable = false)
    private boolean privateInquiry;

    // 비공개 문의 비밀번호 (BCrypt 로 암호화한 값). 공개 문의는 null
    @Column(name = "view_password", length = 100)
    private String viewPassword;

    // WAITING(답변 대기) / ANSWERED(답변 완료)
    @Column(name = "status", length = 20, nullable = false)
    private String status = STATUS_WAITING;

    @Column(name = "answer", columnDefinition = "TEXT")
    private String answer;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "answered_at")
    private LocalDateTime answeredAt;

    protected Inquiry() {
    }

    public Inquiry(User user, String topic, String title, String content) {
        this(user, topic, title, content, false, null);
    }

    // encodedPassword: 비공개일 때 암호화한 비밀번호
    public Inquiry(User user, String topic, String title, String content, boolean privateInquiry, String encodedPassword) {
        this.user = user;
        this.topic = topic;
        this.title = title;
        this.content = content;
        this.privateInquiry = privateInquiry;
        this.viewPassword = privateInquiry ? encodedPassword : null;
        this.createdAt = LocalDateTime.now();
    }

    // 답변 저장 (다시 저장하면 답변을 고친다)
    public void answer(String answer) {
        this.answer = answer;
        this.status = STATUS_ANSWERED;
        this.answeredAt = LocalDateTime.now();
    }

    public Long getInquiryId() {
        return inquiryId;
    }

    public User getUser() {
        return user;
    }

    public String getTopic() {
        return topic;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public boolean isPrivateInquiry() {
        return privateInquiry;
    }

    public String getViewPassword() {
        return viewPassword;
    }

    public String getStatus() {
        return status;
    }

    public String getAnswer() {
        return answer;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getAnsweredAt() {
        return answeredAt;
    }
}
