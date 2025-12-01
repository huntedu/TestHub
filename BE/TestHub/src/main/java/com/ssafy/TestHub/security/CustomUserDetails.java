package com.ssafy.TestHub.security;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

import com.ssafy.TestHub.Enum.UserProvider;
import com.ssafy.TestHub.domain.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import lombok.RequiredArgsConstructor;
@RequiredArgsConstructor
public class CustomUserDetails implements UserDetails{
	private final User user;
	
	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		// TODO Auto-generated method stub
		List<GrantedAuthority> list = new ArrayList();
//		list.add(new GrantedAuthority() {
//
//			@Override
//			public String getAuthority() {
//				return userEntity.getRole();
//			}
//		});
		// 사용자만 있을 경우 최소 권한 부여 시
		list.add(new SimpleGrantedAuthority("ROLE_"+user.getUserType()));
		return list;
	}

	@Override
	public String getPassword() {
		// TODO Auto-generated method stub
		return user.getPassword();
	}

	@Override
	public String getUsername() {
		// TODO Auto-generated method stub
		return user.getUserId();
	}

	public String getLoginId() {
		return user.getLoginId();
	}

	public UserProvider getUserType() {
		return user.getUserType();
	}

	public String getNickname() {
		return user.getNickname();
	}

	public String getProfileImgPath() {
		return user.getProfileImgPath();
	}

	public boolean isLock() {
		return user.isLock();
	}

	@Override
	public boolean isAccountNonLocked() {
		// TODO Auto-generated method stub
		return true;
	}
	
	@Override
	public boolean isAccountNonExpired() {
		// TODO Auto-generated method stub
		return true;
	}
	
	@Override
	public boolean isCredentialsNonExpired() {
		// TODO Auto-generated method stub
		return true;
	}
	@Override
	public boolean isEnabled() {
		// TODO Auto-generated method stub
		return true;
	}
}
