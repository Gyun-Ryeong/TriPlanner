package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;

// password 는 이메일 가입 회원, code(이메일 인증번호)는 네이버 가입 회원에게만 필요하다. 검사는 WithdrawalService
public record WithdrawalRequest(
        String password,
        @NotBlank(message = "확인 문구를 입력해 주세요.") String confirmText,
        String code
) {
}
