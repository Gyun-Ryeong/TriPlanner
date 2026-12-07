package com.triplanner.backend.service;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.WithdrawalRequest;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.TripChecklistItemRepository;
import com.triplanner.backend.repository.TripDayRepository;
import com.triplanner.backend.repository.TripItemRepository;
import com.triplanner.backend.repository.TripRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.repository.UserWarningRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// 회원 탈퇴: 탈퇴하면 바로 로그인·API 사용이 막히고, 보관 기간(14일)이 지나면 회원과 관련 데이터를 모두 파기한다.
// 보관 기간은 약관(약관동의.md, 개인정보 수집·이용 3항)과 맞아야 하므로 바꿀 때는 약관 문구도 함께 고친다.
@Service
public class WithdrawalService {

    public static final int RETENTION_DAYS = 14;

    // 탈퇴 화면에서 직접 입력하게 하는 확인 문구 (프론트 ProfileEdit 의 WITHDRAW_CONFIRM_TEXT 와 같은 값)
    static final String CONFIRM_TEXT = "회원탈퇴";

    private static final Logger log = LoggerFactory.getLogger(WithdrawalService.class);

    private final UserRepository userRepository;
    private final TripRepository tripRepository;
    private final TripDayRepository tripDayRepository;
    private final TripItemRepository tripItemRepository;
    private final TripChecklistItemRepository checklistRepository;
    private final InquiryRepository inquiryRepository;
    private final UserWarningRepository warningRepository;
    private final PasswordEncoder passwordEncoder;
    private final WithdrawalCodeService codeService;

    public WithdrawalService(
            UserRepository userRepository,
            TripRepository tripRepository,
            TripDayRepository tripDayRepository,
            TripItemRepository tripItemRepository,
            TripChecklistItemRepository checklistRepository,
            InquiryRepository inquiryRepository,
            UserWarningRepository warningRepository,
            PasswordEncoder passwordEncoder,
            WithdrawalCodeService codeService
    ) {
        this.codeService = codeService;
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
        this.tripRepository = tripRepository;
        this.tripDayRepository = tripDayRepository;
        this.tripItemRepository = tripItemRepository;
        this.checklistRepository = checklistRepository;
        this.inquiryRepository = inquiryRepository;
        this.warningRepository = warningRepository;
    }

    // 네이버 가입 회원(비밀번호 없음)이 탈퇴할 때 쓸 인증번호를 계정 이메일로 보낸다
    public void sendCode(String email) {
        User user = findActiveUser(email);
        if (!user.isNaverSignup()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이메일로 가입한 계정은 비밀번호로 탈퇴합니다.");
        }
        codeService.issue(user.getUserId(), user.getEmail());
    }

    // 확인 문구와 함께 이메일 가입 회원은 비밀번호, 네이버 가입 회원은 이메일 인증번호가 맞아야 탈퇴한다
    // (화면에서 막아 두어도 API를 직접 부르는 경우를 위해 서버에서도 검사한다)
    @Transactional
    public void withdraw(String email, WithdrawalRequest request) {
        User user = findActiveUser(email);
        if (!user.isNaverSignup()
                && (request.password() == null || !passwordEncoder.matches(request.password(), user.getPassword()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "비밀번호가 올바르지 않습니다.");
        }
        if (!CONFIRM_TEXT.equals(request.confirmText().trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "확인 문구가 올바르지 않습니다. '" + CONFIRM_TEXT + "'를 정확히 입력해 주세요.");
        }
        // 확인 문구를 틀렸을 때 인증번호를 써 버리지 않도록 마지막에 확인한다
        if (user.isNaverSignup()) {
            codeService.verify(user.getUserId(), request.code());
        }
        user.withdraw();
    }

    private User findActiveUser(String email) {
        return userRepository.findByEmail(email)
                .filter(found -> !found.isWithdrawn())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자를 찾을 수 없습니다."));
    }

    // 관리자 복구: 보관 기간 안에 탈퇴를 취소한다
    @Transactional
    public void restore(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "회원을 찾을 수 없습니다."));
        if (!user.isWithdrawn()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "탈퇴한 회원이 아닙니다.");
        }
        user.restore();
    }

    // 매시 정각에 보관 기간이 지난 탈퇴 회원을 파기한다 (FK 순서: 체크리스트 → 일정 항목 → 일차 → 여행 → 문의 → 경고 → 회원)
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void purgeExpired() {
        List<User> expired = userRepository.findByWithdrawnAtBefore(LocalDateTime.now().minusDays(RETENTION_DAYS));
        for (User user : expired) {
            Long userId = user.getUserId();
            checklistRepository.deleteAllOfUser(userId);
            tripItemRepository.deleteAllOfUser(userId);
            tripDayRepository.deleteAllOfUser(userId);
            tripRepository.deleteAllOfUser(userId);
            inquiryRepository.deleteAllOfUser(userId);
            warningRepository.deleteAllOfUser(userId);
            userRepository.delete(user);
        }
        if (!expired.isEmpty()) {
            log.info("탈퇴 후 {}일이 지난 회원 {}명의 데이터를 파기했습니다.", RETENTION_DAYS, expired.size());
        }
    }
}
