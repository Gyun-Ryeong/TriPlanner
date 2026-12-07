package com.triplanner.backend.controller;

import com.triplanner.backend.dto.InquiryRequest;
import com.triplanner.backend.dto.InquiryResponse;
import com.triplanner.backend.dto.InquiryUnlockRequest;
import com.triplanner.backend.service.InquiryService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// 고객 문의 게시판
// - GET  /api/inquiries                     : 누구나 (비공개 문의는 가려서 보낸다)
// - POST /api/me/inquiries                  : 문의 등록 (로그인 필요, /api/me/** 는 SecurityConfig 에서 막혀 있다)
// - POST /api/me/inquiries/{id}/unlock      : 작성자가 비밀번호로 비공개 문의 열기
@RestController
public class InquiryController {

    private final InquiryService inquiryService;

    public InquiryController(InquiryService inquiryService) {
        this.inquiryService = inquiryService;
    }

    @GetMapping("/api/inquiries")
    public ResponseEntity<List<InquiryResponse>> board(Authentication authentication) {
        boolean loggedIn = authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken);
        return ResponseEntity.ok(inquiryService.board(loggedIn ? authentication.getName() : null));
    }

    @PostMapping("/api/me/inquiries")
    public ResponseEntity<InquiryResponse> create(Authentication authentication, @Valid @RequestBody InquiryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inquiryService.create(authentication.getName(), request));
    }

    @PostMapping("/api/me/inquiries/{inquiryId}/unlock")
    public ResponseEntity<InquiryResponse> unlock(
            Authentication authentication,
            @PathVariable Long inquiryId,
            @Valid @RequestBody InquiryUnlockRequest request
    ) {
        return ResponseEntity.ok(inquiryService.unlock(authentication.getName(), inquiryId, request));
    }
}
