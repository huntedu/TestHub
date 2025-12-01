package com.ssafy.TestHub.service;

import com.ssafy.TestHub.Enum.ErrorCode;
import com.ssafy.TestHub.config.EnvironmentVariableConfig;
import com.ssafy.TestHub.util.CustomApiException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class RedisService {
    private final StringRedisTemplate redisTemplate;
    private final EnvironmentVariableConfig ev;

    public void storeCode(String prefix, String email, String code, long expiration) {
        String key = prefix+email;
        redisTemplate.opsForValue().set(key, code, expiration, TimeUnit.MINUTES);
    }

    public void verifyCode(String prefix, String email, String userInputCode) {
        String key = prefix+email;
        String storedCode = redisTemplate.opsForValue().get(key);

        if (storedCode == null) {
            throw new CustomApiException(ErrorCode.CODE_EXPIRED);
        }

        if (!storedCode.equals(userInputCode)) {
            throw new CustomApiException(ErrorCode.CODE_INVALID);
        }
    }

    public void removeEmailCode(String prefix, String email) {
        String key = prefix+email;
        redisTemplate.delete(key);
    }

    public boolean doesKeyExist(String email) {
        String key = "auth:"+email;
        return redisTemplate.hasKey(key);
    }

    public void storeRefresh(String userId, String refresh) {
        String key = "refresh:"+userId;
        redisTemplate.opsForValue().set(key, refresh, ev.refreshExpiration, TimeUnit.MINUTES);
    }

    public void removeRefresh(String userId) {
        String key = "refresh:"+userId;
        redisTemplate.delete(key);
    }

    public boolean existsRefresh(String userId, String refresh) {
        String key = "refresh:"+userId;
        String stored = redisTemplate.opsForValue().get(key);

        return stored != null && stored.equals(refresh);
    }

    public long incrementLoginFailureCount(String email) {
        String key = "auth:fail:count:"+email;
        Long failureCount = redisTemplate.opsForValue().increment(key);

        if (failureCount==null) {
            return 0;
        }

        if (failureCount == 1) {
            redisTemplate.expire(key, ev.loginFailExpiration, TimeUnit.MINUTES);
        }

        return failureCount;
    }

    public void resetLoginFailureCount(String email) {
        String key = "auth:fail:count:"+email;
        redisTemplate.delete(key);
    }
}
