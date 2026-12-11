# Imagen única: el backend Spring Boot sirve también el frontend React.

# 1) Compilar el frontend
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Compilar el backend con el frontend dentro (carpeta static)
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app
COPY backend/gymnacio/.mvn/settings-docker.xml /root/.m2/settings.xml
COPY backend/gymnacio/pom.xml ./
RUN mvn -B dependency:go-offline
COPY backend/gymnacio/src ./src
COPY --from=frontend /app/frontend/dist ./src/main/resources/static
RUN mvn -B package -DskipTests && cp target/*.war app.war

# 3) Imagen final, solo con Java
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=backend /app/app.war ./app.war
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8080
CMD ["sh", "-c", "java $JAVA_OPTS -jar app.war"]
