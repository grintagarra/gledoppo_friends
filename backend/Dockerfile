FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
# dipendenze esattamente come in package-lock.json
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
# i dati (volume backend-data) appartengono all'utente «node»: il backend non gira come root
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 3000
# Docker segna il container «healthy» solo se il backend risponde
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
