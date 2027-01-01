FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
ARG DATABASE_PROVIDER=postgres
ENV DATABASE_PROVIDER=$DATABASE_PROVIDER
ENV NEXT_TELEMETRY_DISABLED=1
RUN if [ "$DATABASE_PROVIDER" = "postgres" ]; then DATABASE_URL=postgresql://unused:unused@localhost/unused npm run db:generate; else DATABASE_URL=file:./build.db npm run db:generate; fi
RUN npm run build
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["npm","start"]
