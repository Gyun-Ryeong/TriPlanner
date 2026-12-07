package com.triplanner.backend.service;

import com.triplanner.backend.domain.Inquiry;
import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.InquiryAnswerRequest;
import com.triplanner.backend.dto.InquiryRequest;
import com.triplanner.backend.dto.InquiryResponse;
import com.triplanner.backend.dto.InquiryUnlockRequest;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.security.AdminAccounts;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// 고객 문의 게시판
// - 회원은 공개 또는 비공개로 문의를 남긴다. 비공개는 글마다 비밀번호를 정한다
// - 게시판은 누구나 본다. 비공개 문의는 제목·내용·답변이 가려지고, 작성자가 로그인 + 비밀번호를 넣어야 열린다
// - 관리자는 비밀번호 없이 모두 보고 답변한다
@Service
public class InquiryService {

    // 프론트 supportContent.js 의 CONTACT_TOPICS 와 같은 값
    static final Set<String> TOPICS = Set.of("서비스 이용", "오류 신고", "개인정보", "제안·기타");
    // 프론트 Contact.jsx 의 PASSWORD_MIN·PASSWORD_MAX 와 같은 값
    static final int PASSWORD_MIN = 4;
    static final int PASSWORD_MAX = 20;

    private final InquiryRepository inquiryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminAccounts adminAccounts;

    public InquiryService(
            InquiryRepository inquiryRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AdminAccounts adminAccounts
    ) {
        this.inquiryRepository = inquiryRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminAccounts = adminAccounts;
    }

    @Transactional
    public InquiryResponse create(String email, InquiryRequest request) {
        if (!TOPICS.contains(request.topic())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "문의 유형이 올바르지 않습니다.");
        }
        String encoded = null;
        if (request.privateInquiry()) {
            String password = request.password() == null ? "" : request.password();
            if (password.length() < PASSWORD_MIN || password.length() > PASSWORD_MAX || password.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "비공개 문의 비밀번호는 " + PASSWORD_MIN + "~" + PASSWORD_MAX + "자로 입력해 주세요.");
            }
            encoded = passwordEncoder.encode(password);
        }
        User user = findActiveUser(email);
        Inquiry saved = inquiryRepository.save(new Inquiry(
                user, request.topic(), request.title().trim(), request.content().trim(), request.privateInquiry(), encoded));
        return InquiryResponse.forAuthor(saved);
    }

    // 게시판: 누구나 볼 수 있다. viewerEmail 은 로그인하지 않았으면 null
    // 관리자가 보면 비공개 문의도 비밀번호 없이 모두 열어서 보낸다
    @Transactional(readOnly = true)
    public List<InquiryResponse> board(String viewerEmail) {
        if (adminAccounts.isAdmin(viewerEmail)) {
            return inquiryRepository.findAllByOrderByCreatedAtDesc().stream()
                    .map(InquiryResponse::forAdmin)
                    .toList();
        }
        Long viewerId = viewerEmail == null ? null
                : userRepository.findByEmail(viewerEmail).map(User::getUserId).orElse(null);
        return inquiryRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(inquiry -> InquiryResponse.forBoard(inquiry, Objects.equals(inquiry.getUser().getUserId(), viewerId)))
                .toList();
    }

    // 비공개 문의 열기: 로그인한 작성자 본인이 그 글의 비밀번호를 맞혀야 한다
    @Transactional(readOnly = true)
    public InquiryResponse unlock(String email, Long inquiryId, InquiryUnlockRequest request) {
        User user = findActiveUser(email);
        Inquiry inquiry = findInquiry(inquiryId);
        if (!inquiry.getUser().getUserId().equals(user.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "비공개 문의는 작성자만 볼 수 있습니다.");
        }
        if (inquiry.isPrivateInquiry()
                && !passwordEncoder.matches(request.password(), inquiry.getViewPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "비밀번호가 올바르지 않습니다.");
        }
        return InquiryResponse.forAuthor(inquiry);
    }


    @Transactional
    public InquiryResponse answer(Long inquiryId, InquiryAnswerRequest request) {
        Inquiry inquiry = findInquiry(inquiryId);
        inquiry.answer(request.answer().trim());
        return InquiryResponse.forAdmin(inquiry);
    }

    private Inquiry findInquiry(Long inquiryId) {
        return inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "문의를 찾을 수 없습니다."));
    }

    private User findActiveUser(String email) {
        return userRepository.findByEmail(email)
                .filter(found -> !found.isWithdrawn())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자를 찾을 수 없습니다."));
    }
}
