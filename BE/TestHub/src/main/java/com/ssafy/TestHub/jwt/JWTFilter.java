// JWTFilter.java
package com.ssafy.TestHub.jwt;

import java.io.IOException;
import java.io.PrintWriter;
import java.util.Set;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.security.CustomUserDetails;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException; // 추가
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class JWTFilter extends OncePerRequestFilter {

	private final JWTUtil jwtUtil;

	private static final Set<String> SKIP_EXACT_PATHS = Set.of(
			"/api/auth/jira",
			"/api/auth/jira/oauth/callback",
			"/favicon.ico"
	);

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) throws ServletException {
		String uri = request.getRequestURI();
		if (SKIP_EXACT_PATHS.contains(uri)) return true;

		// 정적 리소스만 prefix 스킵
		return uri.startsWith("/static/") || uri.startsWith("/assets/") || uri.startsWith("/webjars/");
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
			throws ServletException, IOException {

		String authorization = request.getHeader("Authorization");

		if (authorization == null || authorization.isBlank()) {
			filterChain.doFilter(request, response);
			return;
		}

		String accessToken = authorization.trim().startsWith("Bearer ")
				? authorization.trim().substring(7).trim()
				: authorization.trim();

		try {
			if (jwtUtil.isExpired(accessToken)) {
				PrintWriter writer = response.getWriter();
				writer.print("access token expired");
				response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
				return;
			}
		} catch (ExpiredJwtException e) {
			PrintWriter writer = response.getWriter();
			writer.print("access token expired");
			response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
			return;
		} catch (JwtException e) {
			filterChain.doFilter(request, response);
			return;
		}

		String category;
		try {
			category = jwtUtil.getCategory(accessToken);
		} catch (JwtException e) {
			filterChain.doFilter(request, response);
			return;
		}

		if (!"accessToken".equals(category)) {
			PrintWriter writer = response.getWriter();
			writer.print("invalid access token");
			response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
			return;
		}

		String username = jwtUtil.getUsername(accessToken);

		User userEntity = new User();
		userEntity.setUserId(username);

		CustomUserDetails customUserDetails = new CustomUserDetails(userEntity);
		Authentication authToken = new UsernamePasswordAuthenticationToken(
				customUserDetails, null, customUserDetails.getAuthorities());
		SecurityContextHolder.getContext().setAuthentication(authToken);

		filterChain.doFilter(request, response);
	}
}
