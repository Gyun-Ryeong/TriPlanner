package com.triplanner.backend.dto;

// 경고를 준 결과: 지금까지 받은 경고 수, 이번 경고로 강제 탈퇴되었는지
public record WarningResult(long warningCount, int warningLimit, boolean withdrawn) {
}
