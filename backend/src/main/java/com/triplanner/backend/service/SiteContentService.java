package com.triplanner.backend.service;

import com.triplanner.backend.domain.Faq;
import com.triplanner.backend.domain.Notice;
import com.triplanner.backend.domain.SiteDocument;
import com.triplanner.backend.dto.DocumentRequest;
import com.triplanner.backend.dto.DocumentResponse;
import com.triplanner.backend.dto.FaqRequest;
import com.triplanner.backend.dto.FaqResponse;
import com.triplanner.backend.dto.NoticeRequest;
import com.triplanner.backend.dto.NoticeResponse;
import com.triplanner.backend.repository.FaqRepository;
import com.triplanner.backend.repository.NoticeRepository;
import com.triplanner.backend.repository.SiteDocumentRepository;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// 관리자가 고치는 안내 글: 공지사항, 자주 묻는 질문, 이용약관.
// 읽기는 누구나, 쓰기는 /api/admin/** (관리자만)
@Service
public class SiteContentService {

    // 고칠 수 있는 문서 (지금은 이용약관만)
    static final Set<String> DOCUMENT_KEYS = Set.of(SiteDocument.TERMS);

    private final NoticeRepository noticeRepository;
    private final FaqRepository faqRepository;
    private final SiteDocumentRepository documentRepository;

    public SiteContentService(
            NoticeRepository noticeRepository,
            FaqRepository faqRepository,
            SiteDocumentRepository documentRepository
    ) {
        this.noticeRepository = noticeRepository;
        this.faqRepository = faqRepository;
        this.documentRepository = documentRepository;
    }

    // ── 공지사항
    @Transactional(readOnly = true)
    public List<NoticeResponse> notices() {
        return noticeRepository.findAllByOrderByNoticeDateDescNoticeIdDesc().stream().map(NoticeResponse::of).toList();
    }

    @Transactional
    public NoticeResponse createNotice(NoticeRequest request) {
        return NoticeResponse.of(noticeRepository.save(
                new Notice(request.title().trim(), request.body().trim(), request.noticeDate())));
    }

    @Transactional
    public NoticeResponse updateNotice(Long noticeId, NoticeRequest request) {
        Notice notice = noticeRepository.findById(noticeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "공지를 찾을 수 없습니다."));
        notice.update(request.title().trim(), request.body().trim(), request.noticeDate());
        return NoticeResponse.of(notice);
    }

    @Transactional
    public void deleteNotice(Long noticeId) {
        if (!noticeRepository.existsById(noticeId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "공지를 찾을 수 없습니다.");
        }
        noticeRepository.deleteById(noticeId);
    }

    // ── 자주 묻는 질문
    @Transactional(readOnly = true)
    public List<FaqResponse> faqs() {
        return faqRepository.findAllByOrderBySortOrderAscFaqIdAsc().stream().map(FaqResponse::of).toList();
    }

    @Transactional
    public FaqResponse createFaq(FaqRequest request) {
        return FaqResponse.of(faqRepository.save(new Faq(
                request.category().trim(), request.question().trim(), request.answer().trim(), request.sortOrder())));
    }

    @Transactional
    public FaqResponse updateFaq(Long faqId, FaqRequest request) {
        Faq faq = faqRepository.findById(faqId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "질문을 찾을 수 없습니다."));
        faq.update(request.category().trim(), request.question().trim(), request.answer().trim(), request.sortOrder());
        return FaqResponse.of(faq);
    }

    @Transactional
    public void deleteFaq(Long faqId) {
        if (!faqRepository.existsById(faqId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "질문을 찾을 수 없습니다.");
        }
        faqRepository.deleteById(faqId);
    }

    // ── 문서 (이용약관)
    @Transactional(readOnly = true)
    public DocumentResponse document(String docKey) {
        return documentRepository.findById(checkKey(docKey))
                .map(DocumentResponse::of)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "문서를 찾을 수 없습니다."));
    }

    @Transactional
    public DocumentResponse updateDocument(String docKey, DocumentRequest request) {
        String key = checkKey(docKey);
        SiteDocument document = documentRepository.findById(key)
                .orElseGet(() -> documentRepository.save(new SiteDocument(key, request.content().trim())));
        document.update(request.content().trim());
        return DocumentResponse.of(document);
    }

    private String checkKey(String docKey) {
        if (!DOCUMENT_KEYS.contains(docKey)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "문서를 찾을 수 없습니다.");
        }
        return docKey;
    }
}
