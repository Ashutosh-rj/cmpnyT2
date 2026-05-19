# SterlingPay — Enterprise E-Wallet Platform

A production-ready microservices fintech platform built with Spring Boot 3.2 + React 19.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  React Frontend (Vite + TypeScript + TailwindCSS v4)    │
│  Port: 5173 (dev) / 80 (Docker)                         │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼──────────────────────────────┐
│              API Gateway (Spring Cloud Gateway)          │
│  Port: 8080 — JWT validation, routing, CORS             │
└──────┬────────────────┬──────────────────┬──────────────┘
       │                │                  │
┌──────▼──────┐ ┌───────▼──────┐ ┌────────▼──────┐
│ User Service│ │Wallet Service│ │ Txn Service   │
│ Port: 8081  │ │ Port: 8082   │ │ Port: 8083    │
│ MySQL:user_db│ │MySQL:wallet_db│ │MySQL:txn_db  │
└─────────────┘ │ Redis cache  │ │ RabbitMQ pub  │
                │ RabbitMQ pub │ │ Feign→Wallet  │
                └──────────────┘ └───────────────┘
              ┌─────────────────────────────┐
              │ Eureka (Discovery) :8761    │
              │ Config Server       :8888   │
              │ MySQL               :3306   │
              │ RabbitMQ            :5672   │
              │ Redis               :6379   │
              └─────────────────────────────┘
```

## Quick Start (Docker Compose)

```bash
cd backend/
cp .env .env.local        # optional: customise secrets
docker compose up --build
```

All services start in dependency order. Wait ~90 seconds for everything to be healthy.

| Service             | URL                               |
|---------------------|-----------------------------------|
| API Gateway         | http://localhost:8080             |
| Eureka Dashboard    | http://localhost:8761             |
| RabbitMQ Management | http://localhost:15672            |
| Swagger (Gateway)   | http://localhost:8080/swagger-ui.html |

## Local Development (without Docker)

### Prerequisites
- Java 17+, Maven 3.9+
- MySQL 8.0, Redis 7, RabbitMQ 3.x

### Backend
```bash
cd backend/
# Build common library first
mvn -pl common-library install -DskipTests
# Start each service (each in a separate terminal)
mvn -pl discovery-server spring-boot:run
mvn -pl config-server spring-boot:run
mvn -pl api-gateway spring-boot:run
mvn -pl user-service spring-boot:run
mvn -pl wallet-service spring-boot:run
mvn -pl transaction-service spring-boot:run
```

### Frontend
```bash
cd frontend/
npm install
cp .env.example .env    # adjust VITE_API_URL if needed
npm run dev             # http://localhost:5173
```

## Environment Variables

| Variable             | Default               | Description                     |
|----------------------|-----------------------|---------------------------------|
| MYSQL_ROOT_PASSWORD  | rootsecret            | MySQL root password             |
| MYSQL_USER           | sterlingpay           | MySQL app user                  |
| MYSQL_PASSWORD       | sterlingpay123        | MySQL app password              |
| JWT_SECRET           | (see .env)            | HS256 signing secret (≥32 chars)|
| EUREKA_USER          | eureka                | Eureka HTTP Basic user          |
| EUREKA_PASSWORD      | eureka-secret         | Eureka HTTP Basic password      |
| RABBITMQ_USER        | guest                 | RabbitMQ user                   |
| RABBITMQ_PASSWORD    | guest                 | RabbitMQ password               |

## API Overview

| Method | Path                       | Description                    | Auth   |
|--------|----------------------------|--------------------------------|--------|
| POST   | /auth/register             | Register new user              | Public |
| POST   | /auth/login                | Login, returns JWT             | Public |
| GET    | /users/{id}                | Get user by ID                 | JWT    |
| POST   | /wallet/create/{userId}    | Create wallet                  | JWT    |
| GET    | /wallet/my-wallet          | Get authenticated user wallet  | JWT    |
| POST   | /wallet/add-money          | Add funds to wallet            | JWT    |
| POST   | /transactions/transfer     | Transfer to another user       | JWT    |
| POST   | /transactions/payment      | Pay a merchant                 | JWT    |
| GET    | /transactions/my-history   | Paginated transaction history  | JWT    |
