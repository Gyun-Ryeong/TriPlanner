package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.WarningResult;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.repository.UserWarningRepository;
import com.triplanner.backend.security.AdminAccounts;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ModerationServiceTest {

    private UserRepository userRepository;
    private UserWarningRepository warningRepository;
    private InquiryRepository inquiryRepository;
    private ModerationService service;
    private User member;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        warningRepository = mock(UserWarningRepository.class);
        inquiryRepository = mock(InquiryRepository.class);
        service = new ModerationService(userRepository, warningRepository, inquiryRepository,
                new AdminAccounts(List.of("admin@test.local")));
        member = new User("member@test.local", "pw", "회원");
        when(userRepository.findById(1L)).thenReturn(Optional.of(member));
    }

    @Test
    void firstWarningsDoNotWithdraw() {
        when(warningRepository.countByUser_UserId(1L)).thenReturn(2L);

        WarningResult result = service.warn(1L, " 욕설 ");

        assertEquals(2, result.warningCount());
        assertFalse(result.withdrawn());
        assertFalse(member.isWithdrawn());
        verify(warningRepository).save(org.mockito.ArgumentMatchers.argThat(w -> "욕설".equals(w.getReason())));
    }

    @Test
    void thirdWarningWithdrawsMember() {
        when(warningRepository.countByUser_UserId(1L)).thenReturn(3L);

        WarningResult result = service.warn(1L, "도배");

        assertTrue(result.withdrawn());
        assertTrue(member.isWithdrawn());
    }

    @Test
    void adminAccountCannotBeWarnedOrWithdrawn() {
        User admin = new User("admin@test.local", "pw", "관리자");
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));

        assertThrows(ResponseStatusException.class, () -> service.warn(9L, "사유"));
        assertThrows(ResponseStatusException.class, () -> service.forceWithdraw(9L));
        assertFalse(admin.isWithdrawn());
        verify(warningRepository, never()).save(any());
    }

    @Test
    void withdrawnMemberCannotBeWarnedAgain() {
        member.withdraw();

        ResponseStatusException failure = assertThrows(ResponseStatusException.class, () -> service.warn(1L, "사유"));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
    }

    @Test
    void forceWithdrawWithdrawsMember() {
        service.forceWithdraw(1L);

        assertTrue(member.isWithdrawn());
    }

    @Test
    void deletingMissingInquiryIsNotFound() {
        when(inquiryRepository.existsById(5L)).thenReturn(false);

        ResponseStatusException failure = assertThrows(ResponseStatusException.class, () -> service.deleteInquiry(5L));

        assertEquals(HttpStatus.NOT_FOUND, failure.getStatusCode());
        verify(inquiryRepository, never()).deleteById(any());
    }
}
