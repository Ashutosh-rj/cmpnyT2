# ── Build stage ──────────────────────────────────────────────────────────────
FROM maven:3.9.6-eclipse-temurin-17 AS builder
WORKDIR /build

# Copy parent POM and common library (leverages Docker layer cache)
COPY pom.xml .
COPY common-library/ common-library/

# Install common-library to local Maven repo
RUN mvn -pl common-library install -DskipTests -q

# Copy and build the target microservice
COPY discovery-server/ discovery-server/
RUN mvn -pl discovery-server package -DskipTests -q

# ── Runtime stage ─────────────────────────────────────────────────────────────
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /build/discovery-server/target/*.jar app.jar
EXPOSE 8761
ENTRYPOINT ["java",   "-XX:+UseContainerSupport",   "-XX:MaxRAMPercentage=75.0",   "-Djava.security.egd=file:/dev/./urandom",   "-jar", "app.jar"]
