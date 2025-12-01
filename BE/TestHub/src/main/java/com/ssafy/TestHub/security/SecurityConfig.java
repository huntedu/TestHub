package com.ssafy.TestHub.security;

import com.ssafy.TestHub.filter.DevAuthStubFilter;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.repository.user.UserRepository;
import com.ssafy.TestHub.service.RedisService;
import com.ssafy.TestHub.test.DataInitializer;
import com.ssafy.TestHub.util.CookieUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.LogoutFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import com.ssafy.TestHub.jwt.CustomLogoutFilter;
import com.ssafy.TestHub.jwt.JWTFilter;
import com.ssafy.TestHub.jwt.JWTUtil;
import com.ssafy.TestHub.jwt.LoginUsernamePasswordAuthenticationFilter;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {
	private final AuthenticationConfiguration authenticationConfiguration;
	private final JWTUtil jwtUtil;
	private final RedisService redisService;
	private final EnvironmentVariableConfig ev;
	private final CustomOidcUserService customOidcUserService;
	private final OAuth2LoginSuccessHandler oAuth2LoginSuccessHandler;
	private final CookieUtil cookieUtil;
	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
		return config.getAuthenticationManager();
	}

	@Bean
	public SecurityFilterChain filler(HttpSecurity http , @Autowired(required = false) DevAuthStubFilter devAuthStubFilter) throws Exception {
		http.authorizeHttpRequests(auth -> auth
						.requestMatchers(
								"/v3/api-docs/**",       // Swagger API
								"/swagger-ui/**",        // Swagger UI
								"/swagger-ui.html",      // 기본 경로
								"/docs",                  // 네가 지정한 경로라면 여기도
								"/actuator/health", "/actuator/health/**", "/actuator/info",
								"/images/**"
						).permitAll()                // ✅ Swagger만 허용

						.requestMatchers("/api/public/**").permitAll()
						.anyRequest().permitAll()    // ✅ 전부 열기 (개발 중엔 편하게)
						//.anyRequest().authenticated()
				);

		// cors 설정
		http.cors(cors -> cors.configurationSource(new CorsConfigurationSource() {

			@Override
			public CorsConfiguration getCorsConfiguration(HttpServletRequest request) {
				CorsConfiguration config = new CorsConfiguration();
				config.addAllowedOriginPattern("*"); // 모든 도메인 허용 (개발용)
				config.addAllowedHeader("*");
				config.addAllowedMethod("*");
				config.setAllowCredentials(true); // 자격 증명 포함 허용
				config.addExposedHeader("Authorization");
				config.addExposedHeader("accessToken");
				return config;
			}
		}));

		http.csrf(auth -> auth.disable());
		http.formLogin(auth -> auth.disable());
		http.httpBasic(auth -> auth.disable());

		LoginUsernamePasswordAuthenticationFilter loginFilter = new LoginUsernamePasswordAuthenticationFilter(
				authenticationManager(authenticationConfiguration),
				jwtUtil,
				redisService,
				ev,
				cookieUtil
		);

		loginFilter.setFilterProcessesUrl("/api/public/login");

		// formLogin 을 사용하지 안음므로 직접 필터를 등록한다
		http.addFilterAt(loginFilter,
				UsernamePasswordAuthenticationFilter.class);
		// login 전에 jwtToken을 검증하게 한다
		http.addFilterBefore(new JWTFilter(jwtUtil), LoginUsernamePasswordAuthenticationFilter.class);
		// CustomLogout 등록
		http.addFilterBefore(new CustomLogoutFilter(jwtUtil,redisService), LogoutFilter.class);

		http.oauth2Login(oauth2 -> oauth2
				.authorizationEndpoint(a -> a
						.baseUri("/api/public/login/oauth2/authorization"))
				.redirectionEndpoint(r -> r
						.baseUri("/api/public/login/oauth2/code/*"))
				.userInfoEndpoint(userInfo -> userInfo
						.oidcUserService(customOidcUserService) // 사용자 정보를 처리할 서비스 등록
				)
				.successHandler(oAuth2LoginSuccessHandler) // 로그인 성공 후 JWT를 발급하고 리디렉션할 핸들러 등록
		);

		if (devAuthStubFilter != null) { // dev 프로파일일 때만 존재
			http.addFilterBefore(devAuthStubFilter, UsernamePasswordAuthenticationFilter.class);
		}

		// 경로별 인가 작업
		http.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

		return http.build();
	}

}
