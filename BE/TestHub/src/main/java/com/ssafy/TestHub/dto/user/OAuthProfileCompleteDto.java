package com.ssafy.TestHub.dto.user;

import com.ssafy.TestHub.Enum.UserProvider;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OAuthProfileCompleteDto {
    private String nickname;
    private UserProvider userType;
}
