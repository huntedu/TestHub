pipeline {
  agent any
  options { timestamps(); disableConcurrentBuilds() }

  environment {
    DEPLOY_HOST = 'k13b206.p.ssafy.io'
    DEPLOY_USER = 'ubuntu'
    DEPLOY_DIR  = '/home/ubuntu/S13P31B206'
    COMPOSE_YML = "${DEPLOY_DIR}/docker-compose.yml"
  }

  stages {

    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Prepare remote host') {
      steps {
        withCredentials([sshUserPrivateKey(credentialsId: 'deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER')]) {
          sh '''#!/bin/bash
set -eux
ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$SSH_USER@$DEPLOY_HOST" <<'EOS'
  set -eux
  DEPLOY_DIR='/home/ubuntu/S13P31B206'
  DEPLOY_USER='ubuntu'

  command -v git >/dev/null    || { echo git 미설치; exit 1; }
  command -v docker >/dev/null || { echo docker 미설치; exit 1; }
  if docker compose version >/dev/null 2>&1; then
    echo "docker compose 사용"
  elif command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose 사용"
  else
    echo "docker compose/compose-plugin 미설치"; exit 1
  fi

  mkdir -p "$DEPLOY_DIR"
  sudo chown -R "$DEPLOY_USER:$DEPLOY_USER" "$DEPLOY_DIR"
EOS
'''
        }
      }
    }

    stage('Sync Code on remote') {
      steps {
        withCredentials([
          sshUserPrivateKey(credentialsId: 'deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER'),
          string(credentialsId: 'GITLAB_ACCESS_TOKEN', variable: 'GL_TOKEN')
        ]) {
          sh '''#!/bin/bash
set -eux
ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$SSH_USER@$DEPLOY_HOST" \
  "GL_TOKEN='$GL_TOKEN' bash -s" <<'EOS'
  set -euo pipefail
  DEPLOY_DIR='/home/ubuntu/S13P31B206'
  COMPOSE_YML="${DEPLOY_DIR}/docker-compose.yml"
  GL_URL='https://lab.ssafy.com/s13-final/S13P31B206.git'

  : "${GL_TOKEN:?GL_TOKEN missing}"

  cd "$DEPLOY_DIR"

  if [ ! -d .git ]; then
    git init
    git remote add origin "https://oauth2:${GL_TOKEN}@${GL_URL#https://}" || true
  fi
  git remote set-url origin "https://oauth2:${GL_TOKEN}@${GL_URL#https://}"
  git fetch --all --prune
  git checkout -B master origin/master

  test -f "$COMPOSE_YML" || { echo "docker-compose.yml 없음"; ls -al; exit 2; }
EOS
'''
        }
      }
    }

    stage('Build Images (docker-compose)') {
      steps {
        withCredentials([sshUserPrivateKey(credentialsId: 'deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER')]) {
          sh '''#!/bin/bash
set -eux
ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$SSH_USER@$DEPLOY_HOST" <<'EOS'
  set -eux
  DEPLOY_DIR='/home/ubuntu/S13P31B206'
  COMPOSE_YML="${DEPLOY_DIR}/docker-compose.yml"

  cd "$DEPLOY_DIR"
  if docker compose version >/dev/null 2>&1; then
    docker compose   -f "$COMPOSE_YML" build --no-cache backend nginx
  else
    docker-compose   -f "$COMPOSE_YML" build --no-cache backend nginx
  fi
EOS
'''
        }
      }
    }

    // ── Canary: 운영 네트워크에 붙여 포트 미바인딩으로 기동 + 컨테이너당 2회만 폴링 ──
    stage('Canary (probe) Health Check (attach to prod DB/Redis)') {
  steps {
    withCredentials([sshUserPrivateKey(credentialsId: 'deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER')]) {
      sh '''#!/bin/bash
set -euo pipefail
ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$SSH_USER@$DEPLOY_HOST" <<'EOS'
  set -euo pipefail

  DEPLOY_DIR='/home/ubuntu/S13P31B206'
  COMPOSE_YML="${DEPLOY_DIR}/docker-compose.yml"
  cd "$DEPLOY_DIR"

  if docker compose version >/dev/null 2>&1; then
    COMPOSE_BIN="docker compose"
  else
    COMPOSE_BIN="docker-compose"
  fi

  # 운영 네트워크 탐지
  detect_net() {
    local cand
    for cand in backend nginx mysql redis; do
      if docker inspect "$cand" >/dev/null 2>&1; then
        docker inspect -f '{{range $k,$v := .NetworkSettings.Networks}}{{println $k}}{{end}}' "$cand" | head -n1 && return 0
      fi
    done
    docker network ls --format '{{.Name}}' | grep -E 'backend$' | head -n1
  }
  PROD_NET="$(detect_net)"
  [ -n "$PROD_NET" ] || { echo "[probe] 운영 네트워크를 찾지 못했습니다."; exit 10; }
  echo "[probe] 운영 네트워크: $PROD_NET"

  TS="$(date +%s)"
  PROBE_BACK="probe_${TS}_backend"
  PROBE_NGINX="probe_${TS}_nginx"

  # 선 정리
  docker rm -f $(docker ps -aq -f "name=^probe_") 2>/dev/null || true
  cleanup() { docker rm -f "$PROBE_BACK" "$PROBE_NGINX" 2>/dev/null || true; }
  trap cleanup EXIT

  # 포트 미바인딩으로 프로브 실행
  $COMPOSE_BIN -f "$COMPOSE_YML" run -d --no-deps \
  -v /tmp/probe-uploads:/root/uploads \
  -e DATA_INITIALIZING_PROCESS=false \
  --name "$PROBE_BACK" backend
  $COMPOSE_BIN -f "$COMPOSE_YML" run -d --no-deps --name "$PROBE_NGINX" nginx

  # 이미 연결돼 있으면 connect 생략
  ensure_on_net() {
    local c="$1"
    if docker inspect -f '{{range $k,$v := .NetworkSettings.Networks}}{{println $k}}{{end}}' "$c" | grep -q "^${PROD_NET}$"; then
      echo "[probe] $c 이미 ${PROD_NET}에 연결됨"
    else
      docker network connect "$PROD_NET" "$c"
    fi
  }
  ensure_on_net "$PROBE_BACK"  || true
  ensure_on_net "$PROBE_NGINX" || true

  # 컨테이너에 HEALTHCHECK가 정의되어 있는지 판단
  has_healthcheck() {
    local c="$1"
    docker inspect -f '{{if .Config.Healthcheck}}yes{{else}}no{{end}}' "$c" 2>/dev/null
  }

  # 상태/헬스 조회
  get_status() {
    local c="$1"
    docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$c" 2>/dev/null || echo "unknown"
  }

  # healthy 기다리기: HEALTHCHECK 있으면 healthy, 없으면 running
  wait_ready() {
    local c="$1"; local need="healthy"; local deadline=$((SECONDS+180))
    if [ "$(has_healthcheck "$c")" = "no" ]; then need="running"; fi
    while true; do
      if ! docker inspect "$c" >/dev/null 2>&1; then
        echo "[probe] 컨테이너 없음: $c"; return 1
      fi
      local s; s="$(get_status "$c")"
      echo "[probe] $c status=$s (target=$need)"
      [ "$s" = "$need" ] && return 0
      [ $SECONDS -ge $deadline ] && return 1
      sleep 5
    done
  }

  # 백엔드는 HEALTHCHECK 기준으로 healthy까지 대기
  if ! wait_ready "$PROBE_BACK"; then
    echo "[probe] backend 준비 실패. 최근 로그:"
    docker logs --tail 120 "$PROBE_BACK" || true
    exit 20
  fi

  # nginx: HEALTHCHECK가 없으면 running 판단 + 내부 HTTP 프로빙
  if ! wait_ready "$PROBE_NGINX"; then
    echo "[probe] nginx 준비 실패(상태 대기). 최근 로그:"
    docker logs --tail 120 "$PROBE_NGINX" || true
    exit 21
  fi

  # 내부 HTTP 체크 (HEALTHCHECK 없더라도 서비스 응답 보장)
  http_probe_nginx() {
    local tries=12
    while [ $tries -gt 0 ]; do
      if docker exec "$PROBE_NGINX" sh -lc 'command -v curl >/dev/null || apk add -q --no-progress curl >/dev/null 2>&1 || true; curl -fsS http://127.0.0.1/ >/dev/null'; then
        return 0
      fi
      tries=$((tries-1))
      sleep 5
    done
    return 1
  }

  if ! http_probe_nginx; then
    echo "[probe] nginx HTTP 응답 체크 실패 (http://127.0.0.1/)"
    docker exec "$PROBE_NGINX" sh -lc 'nginx -T 2>/dev/null | head -n 80' || true
    exit 22
  fi

  echo "[probe] 모든 프로브 ready (backend healthy, nginx ok + HTTP 200)"
EOS
'''
    }
  }
}



    // Canary 성공 시에만 실제 서비스 교체
    stage('Deploy (docker-compose up)') {
      steps {
        withCredentials([sshUserPrivateKey(credentialsId: 'deploy-ssh', keyFileVariable: 'SSH_KEY', usernameVariable: 'SSH_USER')]) {
          sh '''#!/bin/bash
set -eux
ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" "$SSH_USER@$DEPLOY_HOST" <<'EOS'
  set -eux
  DEPLOY_DIR='/home/ubuntu/S13P31B206'
  COMPOSE_YML="${DEPLOY_DIR}/docker-compose.yml"

  cd "$DEPLOY_DIR"
  if docker compose version >/dev/null 2>&1; then
    docker compose   -f "$COMPOSE_YML" up -d backend nginx
    docker compose   -f "$COMPOSE_YML" ps
  else
    docker-compose   -f "$COMPOSE_YML" up -d backend nginx
    docker-compose   -f "$COMPOSE_YML" ps
  fi
EOS
'''
        }
      }
    }
  }

  post {
    success { echo "🎉 배포 성공! (프로브 healthy → 운영 반영) 🚀" }
    failure { echo "💥 배포 실패! (프로브 실패 시 기존 서비스는 그대로 유지됩니다) 로그 확인" }
    always  { echo "ℹ️ 프로브 컨테이너는 trap으로 자동 정리됩니다." }
  }
}
