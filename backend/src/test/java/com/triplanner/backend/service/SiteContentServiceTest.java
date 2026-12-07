package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.triplanner.backend.domain.Notice;
import com.triplanner.backend.domain.SiteDocument;
import com.triplanner.backend.dto.DocumentRequest;
import com.triplanner.backend.dto.NoticeRequest;
import com.triplanner.backend.dto.NoticeResponse;
import com.triplanner.backend.repository.FaqRepository;
import com.triplanner.backend.repository.NoticeRepository;
import com.triplanner.backend.repository.SiteDocumentRepository;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class SiteContentServiceTest {

    private NoticeRepository noticeRepository;
    private FaqRepository faqRepository;
    private SiteDocumentRepository documentRepository;
    private SiteContentService service;

    @BeforeEach
    void setUp() {
        noticeRepository = mock(NoticeRepository.class);
        faqRepository = mock(FaqRepository.class);
        documentRepository = mock(SiteDocumentRepository.class);
        service = new SiteContentService(noticeRepository, faqRepository, documentRepository);
        when(noticeRepository.save(any(Notice.class))).thenAnswer(call -> call.getArgument(0));
    }

    @Test
    void createNoticeTrimsText() {
        NoticeResponse saved = service.createNotice(new NoticeRequest(" 점검 안내 ", " 내용 ", LocalDate.of(2026, 12, 7)));

        assertEquals("점검 안내", saved.title());
        assertEquals("내용", saved.body());
    }

    @Test
    void updatingMissingNoticeIsNotFound() {
        when(noticeRepository.findById(3L)).thenReturn(Optional.empty());

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.updateNotice(3L, new NoticeRequest("t", "b", LocalDate.now())));

        assertEquals(HttpStatus.NOT_FOUND, failure.getStatusCode());
    }

    @Test
    void deletingMissingFaqIsNotFound() {
        when(faqRepository.existsById(4L)).thenReturn(false);

        assertThrows(ResponseStatusException.class, () -> service.deleteFaq(4L));
        verify(faqRepository, never()).deleteById(any());
    }

    @Test
    void updateTermsChangesContent() {
        SiteDocument terms = new SiteDocument(SiteDocument.TERMS, "옛 약관");
        when(documentRepository.findById(SiteDocument.TERMS)).thenReturn(Optional.of(terms));

        assertEquals("새 약관", service.updateDocument("terms", new DocumentRequest(" 새 약관 ")).content());
        assertEquals("새 약관", terms.getContent());
    }

    @Test
    void unknownDocumentIsNotFound() {
        ResponseStatusException failure = assertThrows(ResponseStatusException.class, () -> service.document("privacy"));

        assertEquals(HttpStatus.NOT_FOUND, failure.getStatusCode());
        verify(documentRepository, never()).findById(any());
    }
}
