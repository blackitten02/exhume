# Stage 1: Build React frontend
FROM node:24-alpine AS frontend-build
WORKDIR /workspace/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Spring Boot backend with JDK 21
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /workspace
COPY backend/pom.xml backend/pom.xml
COPY backend/src backend/src
COPY --from=frontend-build /workspace/frontend/dist backend/src/main/resources/static
WORKDIR /workspace/backend
RUN mvn -B -DskipTests package

# Stage 3: Full JDK 21 runtime
FROM eclipse-temurin:21-jdk AS runtime
WORKDIR /app
COPY --from=backend-build /workspace/backend/target/exhume-backend-0.1.0-SNAPSHOT.jar /app/exhume.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/exhume.jar"]