package com.triplanner.backend.controller;

import com.triplanner.backend.dto.DocumentRequest;
import com.triplanner.backend.dto.DocumentResponse;
import com.triplanner.backend.dto.FaqRequest;
import com.triplanner.backend.dto.FaqResponse;
import com.triplanner.backend.dto.NoticeRequest;
import com.triplanner.backend.dto.NoticeResponse;
import com.triplanner.backend.service.SiteContentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// 공지사항·자주 묻는 질문·이용약관.
// 읽기(/api/notices, /api/faqs, /api/documents/terms)는 누구나, 쓰기(/api/admin/**)는 SecurityConfig 에서 관리자만 허용한다
@RestController
public class SiteContentController {

    private final SiteContentService contentService;

    public SiteContentController(SiteContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/api/notices")
    public ResponseEntity<List<NoticeResponse>> notices() {
        return ResponseEntity.ok(contentService.notices());
    }

    @PostMapping("/api/admin/notices")
    public ResponseEntity<NoticeResponse> createNotice(@Valid @RequestBody NoticeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contentService.createNotice(request));
    }

    @PutMapping("/api/admin/notices/{noticeId}")
    public ResponseEntity<NoticeResponse> updateNotice(@PathVariable Long noticeId, @Valid @RequestBody NoticeRequest request) {
        return ResponseEntity.ok(contentService.updateNotice(noticeId, request));
    }

    @DeleteMapping("/api/admin/notices/{noticeId}")
    public ResponseEntity<Void> deleteNotice(@PathVariable Long noticeId) {
        contentService.deleteNotice(noticeId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/faqs")
    public ResponseEntity<List<FaqResponse>> faqs() {
        return ResponseEntity.ok(contentService.faqs());
    }

    @PostMapping("/api/admin/faqs")
    public ResponseEntity<FaqResponse> createFaq(@Valid @RequestBody FaqRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(contentService.createFaq(request));
    }

    @PutMapping("/api/admin/faqs/{faqId}")
    public ResponseEntity<FaqResponse> updateFaq(@PathVariable Long faqId, @Valid @RequestBody FaqRequest request) {
        return ResponseEntity.ok(contentService.updateFaq(faqId, request));
    }

    @DeleteMapping("/api/admin/faqs/{faqId}")
    public ResponseEntity<Void> deleteFaq(@PathVariable Long faqId) {
        contentService.deleteFaq(faqId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/documents/{docKey}")
    public ResponseEntity<DocumentResponse> document(@PathVariable String docKey) {
        return ResponseEntity.ok(contentService.document(docKey));
    }

    @PutMapping("/api/admin/documents/{docKey}")
    public ResponseEntity<DocumentResponse> updateDocument(@PathVariable String docKey, @Valid @RequestBody DocumentRequest request) {
        return ResponseEntity.ok(contentService.updateDocument(docKey, request));
    }
}
