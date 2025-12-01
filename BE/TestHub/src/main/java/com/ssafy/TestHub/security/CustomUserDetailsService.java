package com.ssafy.TestHub.security;

import com.ssafy.TestHub.Enum.AuthProvider;
import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.domain.User;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.ssafy.TestHub.repository.user.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomUserDetailsService implements UserDetailsService{
	
	private final UserRepository userRepository;
	
	@Override
	public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
		log.info(username);
		User userData = userRepository.findByLoginIdAndAuthType(username, AuthProvider.LOCAL)
				.orElseThrow(() -> new UsernameNotFoundException("존재하지 않는 아이디입니다."));

		if(userData!=null) {
			if (userData.isLock()) {
				throw new LockedException(ErrorCode.ACCOUNT_LOCKED.getMessage());
			}
			return new CustomUserDetails(userData);
		}
		return null;
	}

}
