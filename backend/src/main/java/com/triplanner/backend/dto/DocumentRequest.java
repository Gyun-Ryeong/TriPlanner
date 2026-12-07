package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DocumentRequest(
        @NotBlank(message = "내용을 입력해 주세요.")
        @Size(max = 50000, message = "내용이 너무 깁니다.")
        String content
) {
}
