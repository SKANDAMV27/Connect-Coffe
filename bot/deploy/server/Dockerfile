# Connect Coffee bot for the office web server (compose.server.yml). Build context: bot/.
# bot/Dockerfile stays as it is for Railway until the move is finished.
FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags "-s -w" -o /connect-bot .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata wget \
	&& adduser -D -H -u 10001 bot \
	&& mkdir -p /app/uploads && chown bot /app/uploads
WORKDIR /app
COPY --from=build /connect-bot /app/connect-bot
# Read from the working folder at every start: the schema, and the cafe photos copied into uploads/.
COPY migration.sql /app/migration.sql
COPY seed-uploads /app/seed-uploads
USER bot
ENTRYPOINT ["/app/connect-bot"]
