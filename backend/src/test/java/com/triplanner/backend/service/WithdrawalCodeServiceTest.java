package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class WithdrawalCodeServiceTest {

    private static final Long USER_ID = 1L;
    private static final String EMAIL = "naver@test.local";

    private static class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-11-30T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    private final MutableClock clock = new MutableClock();
    private EmailSender emailSender;
    private WithdrawalCodeService service;

    @BeforeEach
    void setUp() {
        emailSender = mock(EmailSender.class);
        service = new WithdrawalCodeService(emailSender, clock);
    }

    // 보낸 메일 본문에서 6자리 인증번호를 꺼낸다
    private String issueAndReadCode(int totalSends) {
        service.issue(USER_ID, EMAIL);
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailSender, times(totalSends)).send(eq(EMAIL), any(), body.capture());
        Matcher matcher = Pattern.compile("인증번호: (\\d{6})").matcher(body.getValue());
        assertTrue(matcher.find());
        return matcher.group(1);
    }

    private static String wrong(String code) {
        return code.equals("000000") ? "111111" : "000000";
    }

    @Test
    void correctCodeWorksOnlyOnce() {
        String code = issueAndReadCode(1);

        assertDoesNotThrow(() -> service.verify(USER_ID, code));
        assertThrows(ResponseStatusException.class, () -> service.verify(USER_ID, code));
    }

    @Test
    void codeExpiresAfterFiveMinutes() {
        String code = issueAndReadCode(1);
        clock.advance(WithdrawalCodeService.VALID_FOR);

        assertThrows(ResponseStatusException.class, () -> service.verify(USER_ID, code));
    }

    @Test
    void fiveWrongTriesLockTheCode() {
        String code = issueAndReadCode(1);
        for (int i = 0; i < WithdrawalCodeService.MAX_ATTEMPTS; i++) {
            assertThrows(ResponseStatusException.class, () -> service.verify(USER_ID, wrong(code)));
        }

        assertThrows(ResponseStatusException.class, () -> service.verify(USER_ID, code));
    }

    @Test
    void anotherMembersCodeDoesNotWork() {
        String code = issueAndReadCode(1);

        assertThrows(ResponseStatusException.class, () -> service.verify(2L, code));
    }

    @Test
    void resendIsAllowedOnlyAfterOneMinute() {
        issueAndReadCode(1);

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.issue(USER_ID, EMAIL));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, failure.getStatusCode());

        clock.advance(WithdrawalCodeService.RESEND_AFTER);
        String latest = issueAndReadCode(2);
        assertDoesNotThrow(() -> service.verify(USER_ID, latest));
    }

    @Test
    void failedSendCanBeRetriedAtOnce() {
        doThrow(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "fail"))
                .when(emailSender).send(any(), any(), any());
        assertThrows(ResponseStatusException.class, () -> service.issue(USER_ID, EMAIL));

        doNothing().when(emailSender).send(any(), any(), any());

        assertDoesNotThrow(() -> service.issue(USER_ID, EMAIL));
    }
}
