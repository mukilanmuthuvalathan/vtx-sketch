# Production Dockerfile for Google Cloud Run (Node 22 + FFmpeg + Offline TTS)
FROM node:22-slim

# Install FFmpeg and espeak-ng for MP4 transcoding & offline zero-API voiceover on Linux
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    espeak-ng \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies & build frontend
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Cloud Run listens on PORT (defaults to 8080)
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server/index.js"]
