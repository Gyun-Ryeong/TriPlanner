package com.triplanner.backend.service;

import com.triplanner.backend.domain.User;
import com.triplanner.backend.dto.AuthResponse;
import com.triplanner.backend.dto.NaverProfileResponse;
import com.triplanner.backend.dto.NaverSignupRequest;
import com.triplanner.backend.dto.NaverTokenResponse;
import com.triplanner.backend.repository.UserRepository;
import com.triplanner.backend.security.AdminAccounts;
import com.triplanner.backend.security.JwtProvider;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class NaverAuthService {

    private static final int NICKNAME_MAX = 50;

    private final RestClient restClient = RestClient.create();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final AdminAccounts adminAccounts;

    @Value("${naver.login.client-id}")
    private String clientId;

    @Value("${naver.login.client-secret}")
    private String clientSecret;

    @Value("${naver.login.redirect-uri}")
    private String redirectUri;

    @Value("${naver.login.frontend-redirect-base}")
    private String frontendRedirectBase;

    public NaverAuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtProvider jwtProvider,
            AdminAccounts adminAccounts
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtProvider = jwtProvider;
        this.adminAccounts = adminAccounts;
    }

    public String buildAuthorizeUrl() {
        return UriComponentsBuilder.fromUriString("https://nid.naver.com/oauth2.0/authorize")
                .queryParam("response_type", "code")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("state", jwtProvider.generateState())
                .build()
                .toUriString();
    }

    public String handleCallback(String code, String state, String naverError) {
        if (naverError != null) {
            return errorRedirect("네이버 로그인이 취소되었습니다.");
        }
        if (state == null || !jwtProvider.isValidState(state)) {
            return errorRedirect("네이버 로그인 요청이 유효하지 않습니다. 다시 시도해주세요.");
        }
        if (code == null) {
            return errorRedirect("네이버 인증 코드를 받지 못했습니다.");
        }

        NaverTokenResponse tokenResponse;
        try {
            tokenResponse = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https").host("nid.naver.com").path("/oauth2.0/token")
                            .queryParam("grant_type", "authorization_code")
                            .queryParam("client_id", clientId)
                            .queryParam("client_secret", clientSecret)
                            .queryParam("code", code)
                            .queryParam("state", state)
                            .build())
                    .retrieve()
                    .body(NaverTokenResponse.class);
        } catch (RestClientException e) {
            return errorRedirect("네이버 인증 서버와 통신 중 오류가 발생했습니다.");
        }

        if (tokenResponse == null || tokenResponse.accessToken() == null) {
            return errorRedirect("네이버 액세스 토큰을 발급받지 못했습니다.");
        }

        NaverProfileResponse profileResponse;
        try {
            profileResponse = restClient.get()
                    .uri("https://openapi.naver.com/v1/nid/me")
                    .header("Authorization", "Bearer " + tokenResponse.accessToken())
                    .retrieve()
                    .body(NaverProfileResponse.class);
        } catch (RestClientException e) {
            return errorRedirect("네이버 프로필 조회 중 오류가 발생했습니다.");
        }

        if (profileResponse == null || profileResponse.response() == null || profileResponse.response().email() == null) {
            return errorRedirect("네이버 계정에서 이메일 정보를 가져오지 못했습니다. 이메일 제공에 동의해주세요.");
        }

        String email = profileResponse.response().email();
        String nickname = profileResponse.response().nickname() != null ? profileResponse.response().nickname() : email;

        return redirectFor(email, nickname);
    }

    // 네이버에서 받은 계정으로 갈 곳을 정한다: 처음이거나 동의 기록이 없으면 동의 화면, 아니면 로그인
    String redirectFor(String email, String nickname) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user != null && user.isWithdrawn()) {
            return errorRedirect(AuthService.WITHDRAWN_ACCOUNT_MESSAGE);
        }
        if (user == null) {
            return consentRedirect(email, nickname);
        }
        if (user.needsNaverConsent()) {
            return consentRedirect(user.getEmail(), user.getNickname());
        }

        String jwt = jwtProvider.generateToken(user.getUserId(), user.getEmail());

        return UriComponentsBuilder.fromUriString(frontendRedirectBase + "/oauth/naver/callback")
                .queryParam("token", jwt)
                .queryParam("userId", user.getUserId())
                .queryParam("email", user.getEmail())
                .queryParam("nickname", user.getNickname())
                .build()
                .encode()
                .toUriString();
    }

    // 동의 화면에서 필수 약관에 동의하면 그때 계정을 만들고(또는 기존 네이버 계정에 동의를 기록하고) 로그인시킨다
    public AuthResponse completeSignup(NaverSignupRequest request) {
        JwtProvider.NaverSignupClaims claims = jwtProvider.parseNaverSignupToken(request.signupToken())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "동의 가능한 시간이 지났습니다. 네이버 로그인을 다시 시도해 주세요."));
        if (!Boolean.TRUE.equals(request.agreeTerms()) || !Boolean.TRUE.equals(request.agreePrivacy())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "필수 약관에 동의해 주세요.");
        }

        User user = userRepository.findByEmail(claims.email()).orElse(null);
        if (user != null && user.isWithdrawn()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, AuthService.WITHDRAWN_ACCOUNT_MESSAGE);
        }
        if (user == null || user.needsNaverConsent()) {
            if (user == null) {
                user = User.naver(claims.email(), passwordEncoder.encode(UUID.randomUUID().toString()),
                        limitNickname(claims.nickname()));
            }
            user.recordSignupConsent(
                    Boolean.TRUE.equals(request.agreeTripAlerts()),
                    Boolean.TRUE.equals(request.agreeMarketing())
            );
            user = userRepository.save(user);
        }

        String token = jwtProvider.generateToken(user.getUserId(), user.getEmail());
        return new AuthResponse(token, user.getUserId(), user.getEmail(), user.getNickname(), adminAccounts.isAdmin(user.getEmail()));
    }

    // 닉네임이 없어 이메일을 대신 쓰는 경우 DB 칸(50자)을 넘길 수 있다
    private static String limitNickname(String nickname) {
        return nickname.length() > NICKNAME_MAX ? nickname.substring(0, NICKNAME_MAX) : nickname;
    }

    // 토큰은 # 뒤에 담는다 (# 뒤는 서버로 전송되지 않아 접속 기록에 남지 않는다)
    private String consentRedirect(String email, String nickname) {
        return frontendRedirectBase + "/signup/naver#token=" + encode(jwtProvider.generateNaverSignupToken(email, nickname))
                + "&email=" + encode(email)
                + "&nickname=" + encode(nickname);
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String errorRedirect(String message) {
        return UriComponentsBuilder.fromUriString(frontendRedirectBase + "/login")
                .queryParam("error", message)
                .build()
                .encode()
                .toUriString();
    }
}
