FROM node:24-alpine

WORKDIR /app
COPY package.json package.json
COPY backend backend

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080
ENV COLLECTION_DB=/data/collection.db

RUN mkdir -p /data
EXPOSE 8080

CMD ["node", "backend/server.js"]
