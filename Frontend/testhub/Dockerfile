# ===== build stage =====
FROM node:22-alpine AS build
WORKDIR /app
ENV CI=true
ARG VITE_WAS_URL
ENV VITE_WAS_URL=$VITE_WAS_URL
# 의존성 설치
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
WORKDIR /usr/share/nginx/html
# 정적 파일 복사
COPY --from=build /app/dist ./
# 기본 nginx.conf 대체(아래 conf를 프로젝트에 두고 COPY)
COPY ./conf/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]