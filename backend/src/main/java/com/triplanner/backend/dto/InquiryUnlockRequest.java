package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;

// 비공개 문의 열기
public record InquiryUnlockRequest(
        @NotBlank(message = "비밀번호를 입력해 주세요.")
        String password
) {
}
