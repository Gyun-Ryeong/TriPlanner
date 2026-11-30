package com.triplanner.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

// 서비스가 보내는 메일 (지금은 탈퇴 인증번호뿐). 발신 계정은 spring.mail.* 설정
@Service
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);

    private final JavaMailSender mailSender;
    private final String username;

    public EmailSender(JavaMailSender mailSender, @Value("${spring.mail.username:}") String username) {
        this.mailSender = mailSender;
        this.username = username.trim();
    }

    public void send(String to, String subject, String text) {
        if (username.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "메일 발송 설정이 되어 있지 않습니다. 운영팀에 문의해 주세요.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        // 네이버는 보내는 주소가 로그인한 계정과 같아야 한다 (설정에는 아이디만 적어도 된다)
        message.setFrom(username.contains("@") ? username : username + "@naver.com");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        try {
            mailSender.send(message);
        } catch (MailException e) {
            // 받는 주소가 남지 않도록 오류 종류만 기록한다
            log.warn("메일 발송 실패: {}", e.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
    }
}
