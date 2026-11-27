FROM node:24-alpine AS build
WORKDIR /app
# VITE_* values are baked into the JavaScript at build time.
ARG VITE_WORKSPACE_MODE=live
ARG VITE_FIREBASE_PROJECT_ID
ARG VITE_FIREBASE_API_KEY
ARG VITE_FIREBASE_AUTH_DOMAIN
ARG VITE_IDENTITY_PROVIDER
ARG VITE_IDENTITY_TENANT
ARG VITE_ENABLE_SEARCH
ARG VITE_ENABLE_FEEDBACK
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:stable-alpine
ENV BACKEND_ORIGIN=http://127.0.0.1:8000
COPY deploy/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
