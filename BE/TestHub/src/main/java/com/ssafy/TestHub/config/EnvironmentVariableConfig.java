package com.ssafy.TestHub.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class EnvironmentVariableConfig {
    @Value("${expiration.email.auth}")
    public long authExpiration;
    @Value("${expiration.email.auth.success}")
    public long aSuccessExpiration;
    @Value("${expiration.jwt.refresh}")
    public long refreshExpiration;
    @Value("${expiration.jwt.access}")
    public long accessExpiration;
    @Value("${redirect.url.google.oauth}")
    public String oAuthRedirectURL;
    @Value("${chrome.extension.id}")
    public String chromeExtensionId;
    @Value("${chrome.extension.oauth2.client-id}")
    public String chromeExtensionOAuth2ClientId;
    @Value("${chrome.extension.oauth2.client-secret}")
    public String chromeExtensionOAuth2ClientSecret;
    @Value("${chrome.extension.oauth2.client-redirect-uri}")
    public String chromeExtensionOAuth2ClientRedirectURI;
    @Value("${expiration.email.recover}")
    public long recoverExpiration;
    @Value("${expiration.email.recover.success}")
    public long rSuccessExpiration;
    @Value("${spring.user.password.length.min}")
    public int passwordMinLength;
    @Value("${spring.user.login.fail.limit}")
    public long loginFailLimit;
    @Value("${spring.user.login.fail.expiration}")
    public long loginFailExpiration;
}
