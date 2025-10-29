FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
COPY generate-logs.js ./

CMD ["node", "generate-logs.js", "--interval=3000"]
