package com.triplanner.backend.dto;

import com.triplanner.backend.domain.Faq;

public record FaqResponse(Long faqId, String category, String question, String answer, int sortOrder) {

    public static FaqResponse of(Faq faq) {
        return new FaqResponse(faq.getFaqId(), faq.getCategory(), faq.getQuestion(), faq.getAnswer(), faq.getSortOrder());
    }
}
