package com.ssafy.TestHub.jwt;

import java.io.IOException;
import java.util.Collection;
import java.util.Map;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.RedisService;
import com.ssafy.TestHub.util.CookieUtil;
import com.ssafy.TestHub.util.CustomApiException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.ssafy.TestHub.security.CustomUserDetails;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class LoginUsernamePasswordAuthenticationFilter extends UsernamePasswordAuthenticationFilter{
	private final AuthenticationManager authenticationManager;
	private final JWTUtil jwtUtil;
	private final RedisService redisService;
	private final EnvironmentVariableConfig ev;
	private final CookieUtil cookieUtil;
	@Override
	public Authentication attemptAuthentication(HttpServletRequest request, HttpServletResponse response)
			throws AuthenticationException {

		String username = null;
		String password = null;

		if (request.getContentType() != null &&
				request.getContentType().contains("application/json")) {

			try {
				ObjectMapper objectMapper = new ObjectMapper();
				Map<String, String> loginData =
						objectMapper.readValue(request.getInputStream(), new TypeReference<>() {});

				username = loginData.get("loginId");
				password = loginData.get("password");
				request.setAttribute("loginId", username);

				UsernamePasswordAuthenticationToken authToken =
						new UsernamePasswordAuthenticationToken(username, password);

				return authenticationManager.authenticate(authToken);

			} catch (IOException e) {
				throw new RuntimeException(e);
			}
		}
		else {

			UsernamePasswordAuthenticationToken authToken = null;
			// post 방식의 form 방식일때 파라미터 얻기
			username = obtainUsername(request);
			password = obtainPassword(request);
			// 시큐리티에서 검증을 하기위해서는 토큰에 담아야 한다
			authToken = new UsernamePasswordAuthenticationToken(username, password);
			request.setAttribute("loginId", username);
			// json 방식의 요청일때
//		ObjectMapper objectMapper = new ObjectMapper();
//		UserDTO login = null;
//		try {
//			login = objectMapper.readValue(request.getInputStream(), UserDTO.class);
//			System.out.println("login : "+login);
//			authToken = new UsernamePasswordAuthenticationToken(login.getUsername(), login.getPassword());
//		} catch (IOException e) {
//			// TODO Auto-generated catch block
//			e.printStackTrace();
//		}
			return authenticationManager.authenticate(authToken);
		}
	}

	@Override
	protected void successfulAuthentication(HttpServletRequest request, HttpServletResponse response,
											FilterChain chain, Authentication authentication) throws IOException, ServletException {

		System.out.println("login 성공");

		CustomUserDetails customUserDetails = (CustomUserDetails) authentication.getPrincipal();
		String username = customUserDetails.getUsername();
		Collection<? extends GrantedAuthority> authorities = customUserDetails.getAuthorities();
		String role = new String();
		for (GrantedAuthority grantedAuthority : authorities) {
			role = grantedAuthority.getAuthority();
		}

		String clientSource = request.getHeader("X-Client-Source");
		String chromeExtensionId = request.getHeader("Chrome-Extension-Id");
		boolean isExtension = "chromeExtension".equals(clientSource) && ev.chromeExtensionId.equals(chromeExtensionId);
		if (isExtension) {
			clientSource = "web";
		}

		// AccessToken 과 Reflash Token 구현
		String accessToken = jwtUtil.createJwt("accessToken",username, role, clientSource, ev.accessExpiration*60*1000L); // 10분
		String refreshToken = jwtUtil.createJwt("refreshToken",username, role, clientSource, ev.refreshExpiration*60*1000L); // 1시간

		response.setHeader("Authorization", "Bearer " + accessToken);
		// refressToken을 쿠키와 헤더에 저장했음
		response.addCookie(cookieUtil.createCookie("refreshToken",refreshToken, (int) ev.refreshExpiration));

		// database 저장
//		Date date = new Date(System.currentTimeMillis() + 1000*60*60);

//	    RefreshDto refreshEntity = RefreshDto.builder()
//	    .username(username)
//	    .refresh(refreshToken)
//	    .expiration(date.toString()).build();
//	    refreshRepository.save(refreshEntity);
		redisService.storeRefresh(username, refreshToken);

		// 내용담기
//		response.setContentType("text/html; charset=utf-8" );
//		response.getWriter().write("header 에 accessToken 담아서 보냈어요\n");
//		response.getWriter().write("AccessToken\n");
//		response.getWriter().write(accessToken+"\n");
//		response.getWriter().write("Cookie 에 refreshToken 담아서 보냈어요\n");
//		response.getWriter().write("RefreshToken\n");
//		response.getWriter().write(refreshToken+"\n");
	}

	@Override
	protected void unsuccessfulAuthentication(HttpServletRequest request, HttpServletResponse response,
											  AuthenticationException failed) throws IOException, ServletException {
		//System.out.println("Login Fail");
		System.out.println("login 실패");
		System.out.println(failed.getMessage());

		ErrorCode errorCode;
		if ("계정이 잠겼습니다. 비밀번호를 변경해주세요.".equals(failed.getMessage())) {
			errorCode = ErrorCode.ACCOUNT_LOCKED;
		}
		else {
			errorCode = ErrorCode.AUTH_INVALID_CREDENTIALS;
		}


		response.setStatus(errorCode.getStatus().value());
		response.setContentType("text/plain;charset=UTF-8");
		response.getWriter().write(errorCode.getMessage());
	}
}