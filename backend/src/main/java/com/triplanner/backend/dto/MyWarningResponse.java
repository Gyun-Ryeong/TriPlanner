package com.triplanner.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

// 회원 본인이 받은 경고 (마이페이지·상단 안내). 경고한 관리자는 알려 주지 않는다
public record MyWarningResponse(int warningLimit, List<Item> warnings) {

    public record Item(String reason, LocalDateTime createdAt) {
    }
}
