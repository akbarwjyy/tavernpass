FROM golang:1.25-alpine AS builder
WORKDIR /src
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/tavernpass-api ./cmd/server

FROM alpine:3.22
RUN adduser -D -H -u 10001 app
COPY --from=builder /out/tavernpass-api /usr/local/bin/tavernpass-api
USER app
EXPOSE 8080
ENTRYPOINT ["tavernpass-api"]
