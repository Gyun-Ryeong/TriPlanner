package com.triplanner.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// 문의 등록. 길이 제한은 프론트 Contact.jsx 의 TITLE_MAX·BODY_MAX·PASSWORD_MIN/MAX 와 같은 값
// privateInquiry 가 true 면 password(4~20자)가 꼭 있어야 한다 (InquiryService 에서 검사)
public record InquiryRequest(
        @NotBlank(message = "문의 유형을 골라 주세요.")
        String topic,
        @NotBlank(message = "제목을 입력해 주세요.")
        @Size(max = 80, message = "제목은 80자 이하여야 합니다.")
        String title,
        @NotBlank(message = "내용을 입력해 주세요.")
        @Size(max = 2000, message = "내용은 2000자 이하여야 합니다.")
        String content,
        boolean privateInquiry,
        String password
) {
}
