package com.triplanner.backend.dto;

public record ProfileResponse(
        Long userId,
        String email,
        String nickname,
        String phone,
        boolean tripAlertsEnabled,
        boolean scheduleAlertsEnabled,
        boolean marketingConsent,
        // 가입 방식: LOCAL(이메일) / NAVER
        String signupProvider
) {
}
