package com.triplanner.backend.dto;

import com.triplanner.backend.domain.Notice;
import java.time.LocalDate;

public record NoticeResponse(Long noticeId, String title, String body, LocalDate noticeDate) {

    public static NoticeResponse of(Notice notice) {
        return new NoticeResponse(notice.getNoticeId(), notice.getTitle(), notice.getBody(), notice.getNoticeDate());
    }
}
