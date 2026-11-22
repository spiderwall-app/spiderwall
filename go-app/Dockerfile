FROM node:24-alpine AS dashboard
WORKDIR /src
COPY frontend-service/package*.json ./
RUN npm ci --legacy-peer-deps --include=optional \
    && node --input-type=module -e "await import('@tailwindcss/vite')"
COPY frontend-service/index.html frontend-service/vite.config.ts frontend-service/tsconfig*.json ./
COPY frontend-service/src/ ./src/
COPY frontend-service/public/ ./public/
ENV VITE_API_URL=/ VITE_MEDIA_URL=/uploads/
RUN npm run build -- --configLoader native

FROM golang:1.26-trixie AS build
RUN apt-get update && apt-get install -y --no-install-recommends libmodsecurity-dev \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY go-app/go.mod go-app/go.sum ./
RUN go mod download
COPY go-app/cmd/ ./cmd/
COPY go-app/internal/ ./internal/
RUN CGO_ENABLED=1 go build -tags modsecurity -trimpath -o /spiderwall-proxy ./cmd/spiderwall

FROM python:3.12-slim-trixie
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl libgomp1 libmodsecurity3t64 modsecurity-crs \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /srv/avatars /srv/go-models /srv/acme \
    && chown 65534:65534 /srv/avatars /srv/go-models /srv/acme \
    && chmod 0700 /srv/go-models /srv/acme
ARG GEOIP_DATABASE_MONTH=2026-11
RUN mkdir -p /usr/share/spiderwall \
    && curl -fsSL --retry 3 --max-time 120 -o /tmp/country.mmdb.gz "https://download.db-ip.com/free/dbip-country-lite-${GEOIP_DATABASE_MONTH}.mmdb.gz" \
    && gzip -dc /tmp/country.mmdb.gz > /usr/share/spiderwall/country.mmdb \
    && rm /tmp/country.mmdb.gz
COPY go-app/modsecurity/modsecurity.conf /etc/spiderwall/modsecurity.conf
COPY go-app/tools/requirements.txt /opt/trainer/requirements.txt
RUN pip install --no-cache-dir -r /opt/trainer/requirements.txt
COPY go-app/tools/train_model.py go-app/tools/export_models.py /opt/trainer/
ENV PYTHONDONTWRITEBYTECODE=1
COPY --from=build /spiderwall-proxy /usr/local/bin/spiderwall-proxy
COPY --from=dashboard /src/dist/ /srv/dashboard/
USER 65534:65534
EXPOSE 9000 8000
ENTRYPOINT ["/usr/local/bin/spiderwall-proxy"]
