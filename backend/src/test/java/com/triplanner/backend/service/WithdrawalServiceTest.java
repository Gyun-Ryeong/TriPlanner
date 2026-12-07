package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.WithdrawalRequest;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.TripChecklistItemRepository;
import com.triplanner.backend.repository.TripDayRepository;
import com.triplanner.backend.repository.TripItemRepository;
import com.triplanner.backend.repository.TripRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.repository.UserWarningRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class WithdrawalServiceTest {

    private static final String EMAIL = "member@test.local";

    private UserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private WithdrawalService service;
    private WithdrawalCodeService codeService;
    private User user;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        codeService = mock(WithdrawalCodeService.class);
        service = new WithdrawalService(
                userRepository,
                mock(TripRepository.class),
                mock(TripDayRepository.class),
                mock(TripItemRepository.class),
                mock(TripChecklistItemRepository.class),
                mock(InquiryRepository.class),
                mock(UserWarningRepository.class),
                passwordEncoder,
                codeService);

        user = new User(EMAIL, "encoded-password", "회원");
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("right-password", "encoded-password")).thenReturn(true);
    }

    @Test
    void withdrawsWhenPasswordAndConfirmTextAreCorrect() {
        service.withdraw(EMAIL, new WithdrawalRequest("right-password", "회원탈퇴", null));

        assertTrue(user.isWithdrawn());
    }

    @Test
    void wrongPasswordDoesNotWithdraw() {
        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.withdraw(EMAIL, new WithdrawalRequest("wrong-password", "회원탈퇴", null)));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        assertFalse(user.isWithdrawn());
    }

    @Test
    void emailMemberCannotWithdrawWithoutPassword() {
        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.withdraw(EMAIL, new WithdrawalRequest(null, "회원탈퇴", null)));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        assertFalse(user.isWithdrawn());
    }

    private User naverUser() {
        User naver = User.naver(EMAIL, "encoded-random", "네이버회원");
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(naver));
        return naver;
    }

    @Test
    void naverMemberWithdrawsWithEmailCode() {
        User naver = naverUser();

        service.withdraw(EMAIL, new WithdrawalRequest(null, "회원탈퇴", "123456"));

        verify(codeService).verify(naver.getUserId(), "123456");
        assertTrue(naver.isWithdrawn());
    }

    @Test
    void naverMemberCannotWithdrawWithWrongCode() {
        User naver = naverUser();
        doThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "wrong"))
                .when(codeService).verify(naver.getUserId(), "000000");

        assertThrows(ResponseStatusException.class,
                () -> service.withdraw(EMAIL, new WithdrawalRequest(null, "회원탈퇴", "000000")));

        assertFalse(naver.isWithdrawn());
    }

    @Test
    void wrongConfirmTextDoesNotUseUpTheCode() {
        User naver = naverUser();

        assertThrows(ResponseStatusException.class,
                () -> service.withdraw(EMAIL, new WithdrawalRequest(null, "탈퇴", "123456")));

        verify(codeService, never()).verify(any(), any());
        assertFalse(naver.isWithdrawn());
    }

    @Test
    void codeIsSentOnlyToNaverMembers() {
        assertThrows(ResponseStatusException.class, () -> service.sendCode(EMAIL));
        verify(codeService, never()).issue(any(), any());

        User naver = naverUser();
        service.sendCode(EMAIL);

        verify(codeService).issue(naver.getUserId(), EMAIL);
    }

    @Test
    void wrongConfirmTextDoesNotWithdraw() {
        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.withdraw(EMAIL, new WithdrawalRequest("right-password", "탈퇴", null)));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        assertFalse(user.isWithdrawn());
    }
}
