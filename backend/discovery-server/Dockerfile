## ── Build stage ──────────────────────────────────────────────────────────────
#FROM maven:3.9.6-eclipse-temurin-17 AS builder
#WORKDIR /build
#
## Copy parent POM and common library (leverages Docker layer cache)
#COPY pom.xml .
#COPY common-library/ common-library/
#
## Install common-library to local Maven repo
#RUN mvn -pl common-library install -DskipTests -q
#
## Copy and build the target microservice
#COPY discovery-server/ discovery-server/
#RUN mvn -pl discovery-server package -DskipTests -q
#
## ── Runtime stage ─────────────────────────────────────────────────────────────
#FROM eclipse-temurin:17-jre-alpine
#WORKDIR /app
#COPY --from=builder /build/discovery-server/target/*.jar app.jar
#EXPOSE 8761
#ENTRYPOINT ["java",   "-XX:+UseContainerSupport",   "-XX:MaxRAMPercentage=75.0",   "-Djava.security.egd=file:/dev/./urandom",   "-jar", "app.jar"]

# ── Build stage ──────────────────────────────────────────────────────────────
FROM maven:3.9.6-eclipse-temurin-17 AS builder
WORKDIR /build

# 1. Copy ONLY the parent POM
COPY pom.xml .

# 2. Install the parent POM non-recursively.
# The -N flag tells Maven NOT to look for the missing child modules yet.
RUN mvn install -N -q

# 3. Copy and install common-library using -f to bypass the root reactor
COPY common-library/ common-library/
RUN mvn -f common-library/pom.xml install -DskipTests -q

# 4. Copy and build the target microservice using -f
COPY discovery-server/ discovery-server/
RUN mvn -f discovery-server/pom.xml package -DskipTests -q

# ── Runtime stage ─────────────────────────────────────────────────────────────
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /build/discovery-server/target/*.jar app.jar
EXPOSE 8761
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]