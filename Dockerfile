# Static Pet Spa frontend — served with nginx
FROM nginx:1.27-alpine

# Remove default welcome page
RUN rm -rf /usr/share/nginx/html/*

# App files (respect .dockerignore)
COPY . /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1
