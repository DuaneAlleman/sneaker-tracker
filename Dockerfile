FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 8096
VOLUME ["/app/data"]
CMD ["npm", "start"]
