package com.triplanner.backend.dto;

import com.triplanner.backend.domain.Inquiry;
import java.time.LocalDateTime;

// 문의 한 건.
// - 게시판(누구나): 비공개 문의는 제목·내용·답변을 비우고(locked=true), 작성자는 가린 닉네임(authorMasked)만 보낸다
// - 작성자가 비밀번호로 연 문의: 전부 보낸다
// - 관리자: 전부 + 작성자 번호(경고용)·이메일·닉네임
// 비밀번호(암호화한 값 포함)는 어떤 경우에도 보내지 않는다
public record InquiryResponse(
        Long inquiryId,
        String topic,
        String title,
        String content,
        String status,
        String answer,
        LocalDateTime createdAt,
        LocalDateTime answeredAt,
        boolean privateInquiry,
        boolean locked,
        boolean mine,
        String authorMasked,
        Long authorId,
        String authorEmail,
        String authorNickname
) {

    // 게시판 한 줄. mine: 지금 보는 사람이 쓴 문의인지 (비밀번호 입력칸을 보여 줄지 정한다)
    public static InquiryResponse forBoard(Inquiry inquiry, boolean mine) {
        boolean locked = inquiry.isPrivateInquiry();
        return new InquiryResponse(
                inquiry.getInquiryId(),
                inquiry.getTopic(),
                locked ? null : inquiry.getTitle(),
                locked ? null : inquiry.getContent(),
                inquiry.getStatus(),
                locked ? null : inquiry.getAnswer(),
                inquiry.getCreatedAt(),
                inquiry.getAnsweredAt(),
                inquiry.isPrivateInquiry(),
                locked,
                mine,
                maskNickname(inquiry.getUser().getNickname()),
                null,
                null,
                null
        );
    }

    // 작성자 본인: 방금 쓴 문의, 비밀번호로 연 비공개 문의
    public static InquiryResponse forAuthor(Inquiry inquiry) {
        return full(inquiry, null, null, null, true);
    }

    public static InquiryResponse forAdmin(Inquiry inquiry) {
        return full(inquiry, inquiry.getUser().getUserId(), inquiry.getUser().getEmail(), inquiry.getUser().getNickname(), false);
    }

    private static InquiryResponse full(Inquiry inquiry, Long authorId, String email, String nickname, boolean mine) {
        return new InquiryResponse(
                inquiry.getInquiryId(),
                inquiry.getTopic(),
                inquiry.getTitle(),
                inquiry.getContent(),
                inquiry.getStatus(),
                inquiry.getAnswer(),
                inquiry.getCreatedAt(),
                inquiry.getAnsweredAt(),
                inquiry.isPrivateInquiry(),
                false,
                mine,
                maskNickname(inquiry.getUser().getNickname()),
                authorId,
                email,
                nickname
        );
    }

    // '홍길동' → '홍**', 'abc@naver.com' → 'a**' (네이버 회원은 이메일이 닉네임일 수 있어 첫 글자만 남긴다)
    static String maskNickname(String nickname) {
        if (nickname == null || nickname.isBlank()) {
            return "회원";
        }
        String trimmed = nickname.strip();
        return new String(Character.toChars(trimmed.codePointAt(0))) + "**";
    }
}
