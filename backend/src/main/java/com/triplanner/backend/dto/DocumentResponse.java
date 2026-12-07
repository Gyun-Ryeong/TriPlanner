package com.triplanner.backend.dto;

import com.triplanner.backend.domain.SiteDocument;
import java.time.LocalDateTime;

public record DocumentResponse(String docKey, String content, LocalDateTime updatedAt) {

    public static DocumentResponse of(SiteDocument document) {
        return new DocumentResponse(document.getDocKey(), document.getContent(), document.getUpdatedAt());
    }
}
