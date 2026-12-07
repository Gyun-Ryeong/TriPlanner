package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

// 관리자가 고치는 긴 문서 (지금은 이용약관 'terms' 하나). 회원가입 동의 화면과 이용약관 화면이 같은 문구를 쓴다
@Entity
@Table(name = "site_document")
public class SiteDocument {

    public static final String TERMS = "terms";

    @Id
    @Column(name = "doc_key", length = 30)
    private String docKey;

    @Column(name = "content", columnDefinition = "MEDIUMTEXT", nullable = false)
    private String content;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected SiteDocument() {
    }

    public SiteDocument(String docKey, String content) {
        this.docKey = docKey;
        update(content);
    }

    public void update(String content) {
        this.content = content;
        this.updatedAt = LocalDateTime.now();
    }

    public String getDocKey() {
        return docKey;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
