package com.triplanner.backend.service;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.domain.UserWarning;
import com.triplanner.backend.dto.MyWarningResponse;
import com.triplanner.backend.dto.WarningResult;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.repository.UserWarningRepository;
import com.triplanner.backend.security.AdminAccounts;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// 관리자 운영 조치: 문의 글 삭제, 회원 경고, 강제 탈퇴.
// 경고가 WARNING_LIMIT 번 쌓이면 자동으로 강제 탈퇴된다. 강제 탈퇴도 일반 탈퇴와 같이 14일 보관 뒤 파기되고, 그 안에는 관리자가 복구할 수 있다.
// 기준(3회)은 이용약관 제9조와 맞아야 하므로 바꿀 때는 약관 문구(consentTexts.js)도 함께 고친다.
@Service
public class ModerationService {

    public static final int WARNING_LIMIT = 3;

    private final UserRepository userRepository;
    private final UserWarningRepository warningRepository;
    private final InquiryRepository inquiryRepository;
    private final AdminAccounts adminAccounts;

    public ModerationService(
            UserRepository userRepository,
            UserWarningRepository warningRepository,
            InquiryRepository inquiryRepository,
            AdminAccounts adminAccounts
    ) {
        this.userRepository = userRepository;
        this.warningRepository = warningRepository;
        this.inquiryRepository = inquiryRepository;
        this.adminAccounts = adminAccounts;
    }

    @Transactional
    public WarningResult warn(Long userId, String reason) {
        User user = findTarget(userId);
        warningRepository.save(new UserWarning(user, reason.trim()));
        long count = warningRepository.countByUser_UserId(userId);
        boolean withdrawn = count >= WARNING_LIMIT;
        if (withdrawn) {
            user.withdraw();
        }
        return new WarningResult(count, WARNING_LIMIT, withdrawn);
    }

    @Transactional
    public void forceWithdraw(Long userId) {
        findTarget(userId).withdraw();
    }

    @Transactional
    public void deleteInquiry(Long inquiryId) {
        if (!inquiryRepository.existsById(inquiryId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "문의를 찾을 수 없습니다.");
        }
        inquiryRepository.deleteById(inquiryId);
    }

    @Transactional(readOnly = true)
    public MyWarningResponse myWarnings(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자를 찾을 수 없습니다."));
        return new MyWarningResponse(WARNING_LIMIT,
                warningRepository.findByUser_UserIdOrderByCreatedAtDesc(user.getUserId()).stream()
                        .map(w -> new MyWarningResponse.Item(w.getReason(), w.getCreatedAt()))
                        .toList());
    }

    // 경고·강제 탈퇴 대상: 탈퇴하지 않은 일반 회원 (관리자 계정은 막는다)
    private User findTarget(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "회원을 찾을 수 없습니다."));
        if (adminAccounts.isAdmin(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "관리자 계정에는 경고하거나 탈퇴시킬 수 없습니다.");
        }
        if (user.isWithdrawn()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미 탈퇴한 회원입니다.");
        }
        return user;
    }
}
