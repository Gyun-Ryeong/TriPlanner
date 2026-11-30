package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.AuthResponse;
import com.triplanner.backend.dto.NaverSignupRequest;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.security.AdminAccounts;
import com.triplanner.backend.security.JwtProvider;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

class NaverAuthServiceTest {

    private static final String EMAIL = "naver@test.local";

    private final JwtProvider jwtProvider = new JwtProvider("test-secret-test-secret-test-secret-test", 60_000);

    private UserRepository userRepository;
    private NaverAuthService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(passwordEncoder.encode(any())).thenReturn("encoded-random");
        when(userRepository.save(any(User.class))).thenAnswer(call -> call.getArgument(0));
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        service = new NaverAuthService(userRepository, passwordEncoder, jwtProvider, mock(AdminAccounts.class));
        ReflectionTestUtils.setField(service, "frontendRedirectBase", "http://front");
    }

    private NaverSignupRequest consent(String token, boolean terms, boolean privacy) {
        return new NaverSignupRequest(token, terms, privacy, true, false);
    }

    @Test
    void newNaverAccountGoesToConsentWithoutBeingSaved() {
        String redirect = service.redirectFor(EMAIL, "네이버회원");

        assertTrue(redirect.startsWith("http://front/signup/naver#token="));
        verify(userRepository, never()).save(any());
    }

    @Test
    void consentCreatesNaverAccount() {
        String token = jwtProvider.generateNaverSignupToken(EMAIL, "네이버회원");

        AuthResponse response = service.completeSignup(consent(token, true, true));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertEquals(User.PROVIDER_NAVER, saved.getValue().getSignupProvider());
        assertFalse(saved.getValue().needsNaverConsent());
        assertNotNull(response.token());
    }

    @Test
    void missingRequiredConsentDoesNotCreateAccount() {
        String token = jwtProvider.generateNaverSignupToken(EMAIL, "네이버회원");

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.completeSignup(consent(token, true, false)));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginTokenCannotBeUsedAsSignupToken() {
        String loginToken = jwtProvider.generateToken(1L, EMAIL);

        assertThrows(ResponseStatusException.class, () -> service.completeSignup(consent(loginToken, true, true)));

        verify(userRepository, never()).save(any());
    }

    @Test
    void signupTokenIsNotALoginToken() {
        String token = jwtProvider.generateNaverSignupToken(EMAIL, "네이버회원");

        // 인증 필터는 subject 를 이메일로 쓴다. 가입 토큰의 subject 는 이메일이 아니어야 한다
        assertFalse(EMAIL.equals(jwtProvider.getEmail(token)));
        assertFalse(jwtProvider.isValidState(token));
    }

    @Test
    void naverAccountWithoutConsentIsAskedAgain() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(User.naver(EMAIL, "encoded", "네이버회원")));

        assertTrue(service.redirectFor(EMAIL, "네이버회원").startsWith("http://front/signup/naver#token="));
    }

    @Test
    void existingEmailAccountLogsInAsBefore() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(new User(EMAIL, "encoded", "일반회원")));

        assertTrue(service.redirectFor(EMAIL, "네이버회원").startsWith("http://front/oauth/naver/callback?token="));
    }

    @Test
    void withdrawnAccountIsRejected() {
        User user = User.naver(EMAIL, "encoded", "네이버회원");
        user.withdraw();
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));

        assertTrue(service.redirectFor(EMAIL, "네이버회원").startsWith("http://front/login?error="));
    }
}
