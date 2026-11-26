FROM nginxinc/nginx-unprivileged:stable-alpine
ENV BACKEND_ORIGIN=http://127.0.0.1:8000
COPY deploy/default.conf.template /etc/nginx/templates/default.conf.template
COPY dist/ /usr/share/nginx/html/
EXPOSE 8080
