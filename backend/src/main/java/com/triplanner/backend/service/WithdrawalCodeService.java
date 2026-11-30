package com.triplanner.backend.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

// 탈퇴 본인 확인용 이메일 인증번호 (비밀번호가 없는 네이버 가입 회원).
// 서버 메모리에만 두므로 서버를 재시작하면 사라지고, 그때는 다시 받으면 된다.
// 처리방침의 '인증번호는 5분 뒤 만료·삭제'와 맞아야 한다.
@Service
public class WithdrawalCodeService {

    static final Duration VALID_FOR = Duration.ofMinutes(5);
    static final Duration RESEND_AFTER = Duration.ofMinutes(1);
    static final int MAX_ATTEMPTS = 5;

    private record Entry(String code, Instant sentAt, int attemptsLeft) {
    }

    private final Map<Long, Entry> entries = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final EmailSender emailSender;
    private final Clock clock;

    @Autowired
    public WithdrawalCodeService(EmailSender emailSender) {
        this(emailSender, Clock.systemUTC());
    }

    WithdrawalCodeService(EmailSender emailSender, Clock clock) {
        this.emailSender = emailSender;
        this.clock = clock;
    }

    // 새 인증번호를 만들어 보낸다. 직전에 보낸 지 1분이 안 됐으면 거절한다
    public void issue(Long userId, String email) {
        Instant now = clock.instant();
        Entry fresh = new Entry(String.format("%06d", random.nextInt(1_000_000)), now, MAX_ATTEMPTS);
        AtomicBoolean tooSoon = new AtomicBoolean();
        // 동시에 두 번 눌러도 메일이 한 통만 나가도록 자리를 먼저 잡는다
        entries.compute(userId, (id, previous) -> {
            if (previous != null && now.isBefore(previous.sentAt().plus(RESEND_AFTER))) {
                tooSoon.set(true);
                return previous;
            }
            return fresh;
        });
        if (tooSoon.get()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "인증번호는 1분에 한 번만 보낼 수 있습니다.");
        }

        try {
            emailSender.send(email, "[TriPlanner] 회원 탈퇴 인증번호", """
                    TriPlanner 회원 탈퇴 인증번호입니다.

                    인증번호: %s

                    5분 안에 탈퇴 화면에 입력해 주세요.
                    본인이 요청하지 않았다면 네이버 계정의 보안 상태를 확인해 주세요.
                    """.formatted(fresh.code()));
        } catch (RuntimeException e) {
            entries.remove(userId, fresh);
            throw e;
        }
    }

    // 맞으면 인증번호를 없애고 돌아온다. 틀리거나 만료됐거나 5번을 넘기면 예외
    public void verify(Long userId, String code) {
        Instant now = clock.instant();
        String[] failure = new String[1];
        entries.compute(userId, (id, entry) -> {
            if (entry == null || !now.isBefore(entry.sentAt().plus(VALID_FOR))) {
                failure[0] = "인증번호가 만료됐거나 발급되지 않았습니다. 인증번호를 다시 받아 주세요.";
                return null;
            }
            if (entry.attemptsLeft() <= 0) {
                failure[0] = "입력 횟수를 넘었습니다. 인증번호를 다시 받아 주세요.";
                return entry;
            }
            if (code != null && entry.code().equals(code.trim())) {
                return null;
            }
            int left = entry.attemptsLeft() - 1;
            failure[0] = left > 0
                    ? "인증번호가 올바르지 않습니다. (남은 횟수 " + left + "번)"
                    : "입력 횟수를 넘었습니다. 인증번호를 다시 받아 주세요.";
            return new Entry(entry.code(), entry.sentAt(), left);
        });
        if (failure[0] != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, failure[0]);
        }
    }

    // 만료된 인증번호는 1분마다 지운다
    @Scheduled(fixedDelay = 60_000)
    void removeExpired() {
        Instant limit = clock.instant().minus(VALID_FOR);
        entries.values().removeIf(entry -> !entry.sentAt().isAfter(limit));
    }
}
