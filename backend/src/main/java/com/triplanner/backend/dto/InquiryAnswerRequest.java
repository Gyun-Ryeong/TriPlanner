package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// 관리자 답변 저장
public record InquiryAnswerRequest(
        @NotBlank(message = "답변을 입력해 주세요.")
        @Size(max = 2000, message = "답변은 2000자 이하여야 합니다.")
        String answer
) {
}
