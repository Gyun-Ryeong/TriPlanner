package com.triplanner.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.triplanner.backend.domain.Inquiry;
import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.InquiryAnswerRequest;
import com.triplanner.backend.dto.InquiryRequest;
import com.triplanner.backend.dto.InquiryResponse;
import com.triplanner.backend.dto.InquiryUnlockRequest;
import com.triplanner.backend.repository.InquiryRepository;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.security.AdminAccounts;
import java.lang.reflect.Field;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class InquiryServiceTest {

    private static final String EMAIL = "member@test.local";
    private static final String OTHER_EMAIL = "other@test.local";
    private static final String ADMIN_EMAIL = "admin@test.local";

    private InquiryRepository inquiryRepository;
    private UserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private InquiryService service;
    private User user;
    private User other;

    @BeforeEach
    void setUp() throws Exception {
        inquiryRepository = mock(InquiryRepository.class);
        userRepository = mock(UserRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        service = new InquiryService(inquiryRepository, userRepository, passwordEncoder, new AdminAccounts(List.of(ADMIN_EMAIL)));

        user = withId(new User(EMAIL, "encoded-password", "홍길동"), 1L);
        other = withId(new User(OTHER_EMAIL, "encoded-password", "김철수"), 2L);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(user));
        when(userRepository.findByEmail(OTHER_EMAIL)).thenReturn(Optional.of(other));
        when(inquiryRepository.save(any(Inquiry.class))).thenAnswer(call -> call.getArgument(0));
        when(passwordEncoder.encode("1234")).thenReturn("hashed-1234");
        when(passwordEncoder.matches("1234", "hashed-1234")).thenReturn(true);
    }

    // 테스트용: DB가 정해 주는 회원 번호를 직접 넣는다
    private static User withId(User user, Long id) throws Exception {
        Field field = User.class.getDeclaredField("userId");
        field.setAccessible(true);
        field.set(user, id);
        return user;
    }

    private static InquiryRequest publicRequest() {
        return new InquiryRequest("오류 신고", "  일정 저장 오류 ", " 저장이 안 돼요 ", false, null);
    }

    private static InquiryRequest privateRequest(String password) {
        return new InquiryRequest("개인정보", "열람 요청", "제 정보를 보고 싶어요", true, password);
    }

    @Test
    void createSavesWaitingPublicInquiryWithTrimmedText() {
        InquiryResponse saved = service.create(EMAIL, publicRequest());

        assertEquals("일정 저장 오류", saved.title());
        assertEquals("저장이 안 돼요", saved.content());
        assertEquals(Inquiry.STATUS_WAITING, saved.status());
        assertFalse(saved.privateInquiry());
        assertNull(saved.authorEmail());
    }

    @Test
    void privateInquiryStoresOnlyEncodedPassword() {
        service.create(EMAIL, privateRequest("1234"));

        verify(inquiryRepository).save(org.mockito.ArgumentMatchers.argThat(inquiry ->
                inquiry.isPrivateInquiry() && "hashed-1234".equals(inquiry.getViewPassword())));
    }

    @Test
    void privateInquiryNeedsPasswordOfAllowedLength() {
        for (String bad : new String[] {null, "", "123", "    ", "a".repeat(21)}) {
            ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                    () -> service.create(EMAIL, privateRequest(bad)));
            assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        }
        verify(inquiryRepository, never()).save(any());
    }

    @Test
    void unknownTopicIsRejected() {
        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.create(EMAIL, new InquiryRequest("광고", "제목", "내용", false, null)));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
        verify(inquiryRepository, never()).save(any());
    }

    @Test
    void withdrawnMemberCannotCreate() {
        user.withdraw();

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.create(EMAIL, publicRequest()));

        assertEquals(HttpStatus.UNAUTHORIZED, failure.getStatusCode());
    }

    @Test
    void boardHidesPrivateInquiryAndMasksAuthor() {
        Inquiry open = new Inquiry(user, "서비스 이용", "공개 제목", "공개 내용");
        Inquiry secret = new Inquiry(user, "개인정보", "비밀 제목", "비밀 내용", true, "hashed-1234");
        secret.answer("비밀 답변");
        when(inquiryRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(secret, open));

        List<InquiryResponse> board = service.board(null);

        InquiryResponse lockedRow = board.get(0);
        assertTrue(lockedRow.locked());
        assertNull(lockedRow.title());
        assertNull(lockedRow.content());
        assertNull(lockedRow.answer());
        assertEquals(Inquiry.STATUS_ANSWERED, lockedRow.status());
        assertEquals("홍**", lockedRow.authorMasked());
        assertNull(lockedRow.authorEmail());
        assertFalse(lockedRow.mine());

        InquiryResponse openRow = board.get(1);
        assertFalse(openRow.locked());
        assertEquals("공개 내용", openRow.content());
    }

    @Test
    void boardMarksViewersOwnInquiries() {
        when(inquiryRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(
                new Inquiry(user, "서비스 이용", "내 글", "내용"),
                new Inquiry(other, "서비스 이용", "남의 글", "내용")));

        List<InquiryResponse> board = service.board(EMAIL);

        assertTrue(board.get(0).mine());
        assertFalse(board.get(1).mine());
    }

    @Test
    void adminSeesPrivateInquiryOnBoardWithoutPassword() {
        Inquiry secret = new Inquiry(user, "개인정보", "비밀 제목", "비밀 내용", true, "hashed-1234");
        when(inquiryRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(secret));

        InquiryResponse row = service.board(ADMIN_EMAIL).get(0);

        assertFalse(row.locked());
        assertEquals("비밀 제목", row.title());
        assertEquals("비밀 내용", row.content());
        assertEquals(EMAIL, row.authorEmail());
    }

    @Test
    void authorUnlocksPrivateInquiryWithRightPassword() {
        Inquiry secret = new Inquiry(user, "개인정보", "비밀 제목", "비밀 내용", true, "hashed-1234");
        when(inquiryRepository.findById(5L)).thenReturn(Optional.of(secret));

        InquiryResponse opened = service.unlock(EMAIL, 5L, new InquiryUnlockRequest("1234"));

        assertFalse(opened.locked());
        assertEquals("비밀 내용", opened.content());
    }

    @Test
    void wrongPasswordDoesNotUnlock() {
        Inquiry secret = new Inquiry(user, "개인정보", "비밀 제목", "비밀 내용", true, "hashed-1234");
        when(inquiryRepository.findById(5L)).thenReturn(Optional.of(secret));

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.unlock(EMAIL, 5L, new InquiryUnlockRequest("0000")));

        assertEquals(HttpStatus.BAD_REQUEST, failure.getStatusCode());
    }

    @Test
    void otherMemberCannotUnlockEvenWithRightPassword() {
        Inquiry secret = new Inquiry(user, "개인정보", "비밀 제목", "비밀 내용", true, "hashed-1234");
        when(inquiryRepository.findById(5L)).thenReturn(Optional.of(secret));

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.unlock(OTHER_EMAIL, 5L, new InquiryUnlockRequest("1234")));

        assertEquals(HttpStatus.FORBIDDEN, failure.getStatusCode());
    }


    @Test
    void answerMarksInquiryAnswered() {
        Inquiry inquiry = new Inquiry(user, "서비스 이용", "제목", "내용");
        when(inquiryRepository.findById(7L)).thenReturn(Optional.of(inquiry));

        InquiryResponse answered = service.answer(7L, new InquiryAnswerRequest(" 확인했습니다 "));

        assertEquals(Inquiry.STATUS_ANSWERED, answered.status());
        assertEquals("확인했습니다", answered.answer());
        assertNotNull(answered.answeredAt());
    }

    @Test
    void answeringMissingInquiryIsNotFound() {
        when(inquiryRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException failure = assertThrows(ResponseStatusException.class,
                () -> service.answer(99L, new InquiryAnswerRequest("답변")));

        assertEquals(HttpStatus.NOT_FOUND, failure.getStatusCode());
    }
}
