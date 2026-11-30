package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;

// 네이버로 처음 로그인한 사람의 약관 동의. agreeTerms / agreePrivacy 는 필수(true 여야 가입), 나머지는 선택(없으면 false)
public record NaverSignupRequest(
        @NotBlank(message = "네이버 로그인을 다시 시도해 주세요.") String signupToken,
        Boolean agreeTerms,
        Boolean agreePrivacy,
        Boolean agreeTripAlerts,
        Boolean agreeMarketing
) {
}
