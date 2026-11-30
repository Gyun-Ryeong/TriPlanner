package com.triplanner.backend.controller;

import com.triplanner.backend.dto.AuthResponse;
import com.triplanner.backend.dto.NaverSignupRequest;
import com.triplanner.backend.service.NaverAuthService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/naver")
public class NaverAuthController {

    private final NaverAuthService naverAuthService;

    public NaverAuthController(NaverAuthService naverAuthService) {
        this.naverAuthService = naverAuthService;
    }

    @GetMapping("/login")
    public ResponseEntity<Void> login() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(naverAuthService.buildAuthorizeUrl()))
                .build();
    }

    // 처음 이용하는 네이버 계정의 약관 동의. 동의하면 계정을 만들고 로그인 정보를 돌려준다
    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody NaverSignupRequest request) {
        return ResponseEntity.ok(naverAuthService.completeSignup(request));
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error
    ) {
        String redirectUrl = naverAuthService.handleCallback(code, state, error);
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(redirectUrl))
                .build();
    }
}
