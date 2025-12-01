# ===== build stage =====
FROM amazoncorretto:21 as builder
WORKDIR /app
COPY . .
RUN chmod +x gradlew
RUN --mount=type=cache,target=/root/.gradle \
    ./gradlew clean bootJar -x test

# ===== run stage =====
FROM amazoncorretto:21
ENV TZ=Asia/Seoul \
    JAVA_OPTS="-XX:+UseG1GC -XX:MaxRAMPercentage=75"
WORKDIR /app

# --- ffmpeg & ffprobe (static build) 설치 ---
ARG TARGETARCH
RUN set -eux; \
    # 패키지 매니저 자동 감지
    if command -v dnf >/dev/null 2>&1; then \
        PKG_INSTALL='dnf -y install'; PKG_CLEAN='dnf -y clean all'; DEPS='curl xz tar'; \
    elif command -v yum >/dev/null 2>&1; then \
        PKG_INSTALL='yum -y install'; PKG_CLEAN='yum -y clean all'; DEPS='curl xz tar'; \
    elif command -v apt-get >/dev/null 2>&1; then \
        PKG_INSTALL='apt-get update && apt-get install -y --no-install-recommends'; PKG_CLEAN='rm -rf /var/lib/apt/lists/*'; DEPS='curl xz-utils tar ca-certificates'; \
    elif command -v apk >/dev/null 2>&1; then \
        PKG_INSTALL='apk add --no-cache'; PKG_CLEAN=''; DEPS='curl xz tar'; \
    else echo 'No supported package manager found' >&2; exit 1; fi; \
    eval "$PKG_INSTALL $DEPS"; \
    # 아키텍처별 정적 빌드 URL
    case "${TARGETARCH:-amd64}" in \
      amd64) FFMPEG_URL='https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz' ;; \
      arm64) FFMPEG_URL='https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-arm64-static.tar.xz' ;; \
      *) echo "Unsupported TARGETARCH: ${TARGETARCH}"; exit 1 ;; \
    esac; \
    curl -L "$FFMPEG_URL" -o /tmp/ffmpeg.tar.xz; \
    mkdir -p /tmp/ffmpeg; \
    tar -xJf /tmp/ffmpeg.tar.xz -C /tmp/ffmpeg --strip-components=1; \
    mv /tmp/ffmpeg/ffmpeg /usr/local/bin/ffmpeg; \
    mv /tmp/ffmpeg/ffprobe /usr/local/bin/ffprobe; \
    chmod +x /usr/local/bin/ffmpeg /usr/local/bin/ffprobe; \
    rm -rf /tmp/ffmpeg*; \
    if [ -n "$PKG_CLEAN" ]; then eval "$PKG_CLEAN"; fi

# (선택) 설치 확인
RUN /usr/local/bin/ffmpeg -version && /usr/local/bin/ffprobe -version

# 앱 JAR
COPY --from=builder /app/build/libs/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["sh","-c","java $JAVA_OPTS -jar app.jar"]
