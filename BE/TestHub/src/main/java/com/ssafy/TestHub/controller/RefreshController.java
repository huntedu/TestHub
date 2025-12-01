package com.ssafy.TestHub.controller;

import java.io.IOException;

import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.jwt.JWTUtil;
import com.ssafy.TestHub.service.RedisService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.jsonwebtoken.ExpiredJwtException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class RefreshController {
	private final JWTUtil jwtUtil;
	private final RedisService redisService;
	private final EnvironmentVariableConfig ev;

	@PostMapping("/refresh")
	public ResponseEntity<?> reissue(HttpServletRequest request, HttpServletResponse response) throws IOException {

		// refresh token 가져오기
		// 만약 refreshToken을 디비에 저장했다면 디비로 부터 가져온다
		// 난 세션에 저장했다
		String refresh = null;
		Cookie[] cookies = request.getCookies();
		for (Cookie cookie : cookies) {

			if (cookie.getName().equals("refreshToken")) {

				refresh = cookie.getValue();
			}
		}
		// 헤더 구조라면 헤더에서 리프레쉬토큰을 가져온다
//		refresh = request.getHeader("refreshToken");

		System.out.println(refresh);
		if (refresh == null) {
			// response status code
			return new ResponseEntity<>("refresh token null", HttpStatus.FORBIDDEN);
		}

		// expired check
		try {
			jwtUtil.isExpired(refresh);
		} catch (ExpiredJwtException e) {

			// response status code
			return new ResponseEntity<>("refresh token expired", HttpStatus.FORBIDDEN);
		}

		// 토큰이 refresh인지 확인 (발급시 페이로드에 명시)
		String category = jwtUtil.getCategory(refresh);

		if (!category.equals("refreshToken")) {

			// response status code
			return new ResponseEntity<>("invalid refresh token", HttpStatus.FORBIDDEN);
		}

		// db에서 가져온다
		String username = jwtUtil.getUsername(refresh);
		boolean isExist = redisService.existsRefresh(username, refresh);
		if (!isExist) {
			// response body
			return new ResponseEntity<>("invalid refresh token", HttpStatus.FORBIDDEN);
		}


		String role = jwtUtil.getRole(refresh);
		String clientType = jwtUtil.getClientType(refresh);
		String newAccess = jwtUtil.createJwt("accessToken", username, role, clientType, 1000L*ev.accessExpiration);
		String newRefresh = jwtUtil.createJwt("refreshToken", username, role, clientType, 1000L*ev.refreshExpiration);

		redisService.storeRefresh(username, newRefresh);

//		Date date = new Date(System.currentTimeMillis() + 1000*60*60);
//	    RefreshDto refreshEntity = RefreshDto.builder()
//	    .username(username)
//	    .refresh(newRefresh)
//	    .expiration(date.toString()).build();
//	    refreshRepository.save(refreshEntity);
	    

		// response
		response.setContentType("text/html; charset=utf-8");
		response.setHeader("Authorization", "Bearer " + newAccess);

//		response.getWriter().write("accessToken 재발급\n");
//		response.getWriter().write(newAccess + "\n");
		return new ResponseEntity<>(HttpStatus.OK);
	}
}
