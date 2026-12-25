FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html tsconfig*.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginx:alpine
ENV DPO_UPSTREAM=http://host.docker.internal:8080 \
    ACCREDITATION_UPSTREAM=https://diplom1.cloudpub.ru \
    ACCREDITATION_COOKIE_DOMAIN=diplom1.cloudpub.ru

COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy/default.conf.template /etc/nginx/templates/default.conf.template
EXPOSE 80
