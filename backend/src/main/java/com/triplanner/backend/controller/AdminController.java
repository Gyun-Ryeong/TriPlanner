package com.triplanner.backend.controller;

import com.triplanner.backend.dto.AdminUserResponse;
import com.triplanner.backend.dto.InquiryAnswerRequest;
import com.triplanner.backend.dto.InquiryResponse;
import com.triplanner.backend.dto.WarningRequest;
import com.triplanner.backend.dto.WarningResult;
import com.triplanner.backend.service.AdminService;
import com.triplanner.backend.service.InquiryService;
import com.triplanner.backend.service.ModerationService;
import com.triplanner.backend.service.WithdrawalService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// 관리자: 회원 목록·탈퇴 회원 복구·경고·강제 탈퇴, 고객 문의 답변·삭제 (문의 목록은 게시판 GET /api/inquiries 를 관리자로 본다). /api/admin/** 는 SecurityConfig 에서 관리자(ROLE_ADMIN)만 접근하도록 막는다
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final WithdrawalService withdrawalService;
    private final InquiryService inquiryService;
    private final ModerationService moderationService;

    public AdminController(
            AdminService adminService,
            WithdrawalService withdrawalService,
            InquiryService inquiryService,
            ModerationService moderationService
    ) {
        this.adminService = adminService;
        this.withdrawalService = withdrawalService;
        this.inquiryService = inquiryService;
        this.moderationService = moderationService;
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> users() {
        return ResponseEntity.ok(adminService.listUsers());
    }

    // 탈퇴 회원 복구 (보관 기간 안에만 가능, 기간이 지나면 이미 파기되어 있다)
    @PostMapping("/users/{userId}/restore")
    public ResponseEntity<Void> restoreUser(@PathVariable Long userId) {
        withdrawalService.restore(userId);
        return ResponseEntity.noContent().build();
    }


    // 답변 저장 (이미 답변한 문의는 답변을 고친다)
    @PutMapping("/inquiries/{inquiryId}/answer")
    public ResponseEntity<InquiryResponse> answerInquiry(
            @PathVariable Long inquiryId,
            @Valid @RequestBody InquiryAnswerRequest request
    ) {
        return ResponseEntity.ok(inquiryService.answer(inquiryId, request));
    }

    // 문의 글 삭제
    @DeleteMapping("/inquiries/{inquiryId}")
    public ResponseEntity<Void> deleteInquiry(@PathVariable Long inquiryId) {
        moderationService.deleteInquiry(inquiryId);
        return ResponseEntity.noContent().build();
    }

    // 회원 경고. 경고가 3번 쌓이면 강제 탈퇴된다 (결과의 withdrawn)
    @PostMapping("/users/{userId}/warnings")
    public ResponseEntity<WarningResult> warnUser(@PathVariable Long userId, @Valid @RequestBody WarningRequest request) {
        return ResponseEntity.ok(moderationService.warn(userId, request.reason()));
    }

    // 강제 탈퇴 (14일 보관 뒤 파기, 그 안에는 복구 가능)
    @PostMapping("/users/{userId}/withdraw")
    public ResponseEntity<Void> withdrawUser(@PathVariable Long userId) {
        moderationService.forceWithdraw(userId);
        return ResponseEntity.noContent().build();
    }
}
