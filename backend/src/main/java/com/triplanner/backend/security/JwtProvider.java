package com.triplanner.backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtProvider {

    private final SecretKey key;
    private final long expirationMs;

    public JwtProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms}") long expirationMs
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(Long userId, String email) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(email)
                .claim("userId", userId)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public String getEmail(String token) {
        return parseClaims(token).getSubject();
    }

    public String generateState() {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + 5 * 60 * 1000);

        return Jwts.builder()
                .subject(OAUTH_STATE_SUBJECT)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    public boolean isValidState(String state) {
        try {
            return OAUTH_STATE_SUBJECT.equals(parseClaims(state).getSubject());
        } catch (Exception e) {
            return false;
        }
    }

    // 네이버로 처음 로그인한 사람이 약관에 동의하기 전까지 들고 있는 토큰 (그동안 DB에는 저장하지 않는다).
    // subject 가 이메일이 아니므로 로그인 토큰으로는 쓸 수 없다
    public String generateNaverSignupToken(String email, String nickname) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + 10 * 60 * 1000);

        return Jwts.builder()
                .subject(NAVER_SIGNUP_SUBJECT)
                .claim("email", email)
                .claim("nickname", nickname)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    // 위조됐거나 만료됐거나 다른 용도의 토큰이면 비어 있다
    public Optional<NaverSignupClaims> parseNaverSignupToken(String token) {
        try {
            Claims claims = parseClaims(token);
            if (!NAVER_SIGNUP_SUBJECT.equals(claims.getSubject())) {
                return Optional.empty();
            }
            return Optional.of(new NaverSignupClaims(
                    claims.get("email", String.class), claims.get("nickname", String.class)));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    public record NaverSignupClaims(String email, String nickname) {
    }

    private static final String OAUTH_STATE_SUBJECT = "oauth-state";
    private static final String NAVER_SIGNUP_SUBJECT = "naver-signup";
}
