package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FaqRequest(
        @NotBlank(message = "묶음 이름을 입력해 주세요.")
        @Size(max = 30, message = "묶음 이름은 30자 이하여야 합니다.")
        String category,
        @NotBlank(message = "질문을 입력해 주세요.")
        @Size(max = 200, message = "질문은 200자 이하여야 합니다.")
        String question,
        @NotBlank(message = "답변을 입력해 주세요.")
        @Size(max = 3000, message = "답변은 3000자 이하여야 합니다.")
        String answer,
        int sortOrder
) {
}
