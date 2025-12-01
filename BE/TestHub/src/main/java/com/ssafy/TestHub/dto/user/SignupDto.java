package com.ssafy.TestHub.dto.user;

import com.ssafy.TestHub.Enum.UserProvider;
import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class SignupDto {
    String loginId;
    String password;
    String nickname;
    String code;
    UserProvider userType;
}
