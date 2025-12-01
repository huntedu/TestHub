package com.ssafy.TestHub.security;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.domain.User;
import com.ssafy.TestHub.repository.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomOidcUserService extends OidcUserService {
	
	private final UserRepository userRepository;

	@Override
	public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
		OidcUser oidc2User = super.loadUser(userRequest);
		Map<String, Object> attributes = oidc2User.getAttributes();

		String email = (String) attributes.get("email");
		log.info(String.format("CustomOAuth2UserService loadUser %s", email));
		User user = userRepository.findByLoginIdAndAuthType(email, AuthProvider.GOOGLE)
				.orElseGet(() -> {
					String id = UUID.randomUUID().toString();
					String accessToken = userRequest.getAccessToken().getTokenValue();
					User newUser = User.builder()
							.userId(id)
							.loginId(email)
							.nickname("User_"+id.substring(0,6))
							.authType(AuthProvider.GOOGLE)
							.isLock(false)
							.build();

					return userRepository.save(newUser);
				});

		return oidc2User;
	}
}
