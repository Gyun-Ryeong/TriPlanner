package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// 관리자 경고. 사유는 회원에게 그대로 보인다
public record WarningRequest(
        @NotBlank(message = "경고 사유를 입력해 주세요.")
        @Size(max = 200, message = "경고 사유는 200자 이하여야 합니다.")
        String reason
) {
}
