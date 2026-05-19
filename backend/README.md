# SterlingPay Microservices — Enterprise E-Wallet Platform

A production-grade, interview-level Java Spring Boot Microservices E-Wallet system demonstrating distributed systems, JWT security, event-driven architecture, fault tolerance, and Docker deployment.

---

## Architecture Overview

```
                          ┌──────────────────┐
                          │   API Gateway    │  :8080
                          │ (JWT Validation) │
                          └────────┬─────────┘
                                   │
           ┌───────────────────────┼───────────────────────┐
           │                       │                       │
   ┌───────▼──────┐      ┌────────▼────────┐    ┌────────▼────────┐
   │ User Service │      │ Wallet Service  │    │Transaction Svc  │
   │    :8081     │      │     :8082       │    │     :8083       │
   └──────────────┘      └────────┬────────┘    └────────┬────────┘
           │                      │                      │
           │              ┌───────▼──────────────────────▼──────┐
           │              │              RabbitMQ                │
           │              │  wallet.exchange / txn.exchange      │
           │              └─────────────────────────────────────┘
           │
   ┌───────▼──────────────────────────────────────────────────┐
   │                      MySQL 8                              │
   │   user_db  |  wallet_db  |  transaction_db               │
   └────────────────────────────────────────────────────────── ┘
           │
   ┌───────▼──────┐    ┌───────────────┐    ┌────────────────┐
   │    Redis     │    │ Eureka Server │    │ Config Server  │
   │   (Cache)    │    │    :8761      │    │    :8888       │
   └──────────────┘    └───────────────┘    └────────────────┘
```

### Services

| Service            | Port | Role                                          |
|--------------------|------|-----------------------------------------------|
| discovery-server   | 8761 | Eureka service registry                       |
| config-server      | 8888 | Centralized config (native filesystem)        |
| api-gateway        | 8080 | JWT validation, routing, CORS                 |
| user-service       | 8081 | Registration, login, JWT issuance             |
| wallet-service     | 8082 | Add/deduct money, balance, Redis cache        |
| transaction-service| 8083 | Transfer, payment, history, circuit breaker   |

### Infrastructure

| Service   | Port  | Purpose              |
|-----------|-------|----------------------|
| MySQL 8   | 3306  | Persistent storage   |
| RabbitMQ  | 5672  | Async messaging      |
| RabbitMQ UI | 15672 | Management console |
| Redis     | 6379  | Wallet balance cache |

---

## Tech Stack

- **Java 17** + **Spring Boot 3.2.5**
- **Spring Cloud 2023.0.1** (Eureka, Gateway, OpenFeign, Config)
- **Spring Security 6** (JWT, BCrypt, SecurityFilterChain)
- **MySQL 8** — database-per-service pattern
- **RabbitMQ** — async event-driven messaging
- **Redis** — wallet balance caching
- **Resilience4j** — circuit breaker + retry
- **springdoc-openapi 2.3.0** — Swagger UI
- **Docker Compose** — full local deployment

---

## Phase 0 — Prerequisites

### Required Software

| Software      | Version    | Download                          |
|---------------|------------|-----------------------------------|
| Java JDK      | 17         | https://adoptium.net              |
| Maven         | 3.9+       | https://maven.apache.org          |
| Eclipse IDE   | 2023-12+   | https://eclipse.org/downloads     |
| Docker Desktop| Latest     | https://docker.com/get-started    |
| Git           | Latest     | https://git-scm.com               |
| Postman       | Latest     | https://postman.com               |

### Verify Installation

```bash
java -version      # java version "17.x.x"
mvn -version       # Apache Maven 3.9.x
docker --version   # Docker version 24.x.x
docker compose version  # Docker Compose version v2.x.x
```

### Eclipse Setup

1. Open Eclipse → **Help → Eclipse Marketplace**
2. Search and install: **Spring Tools 4 (STS4)**
3. **Window → Preferences → Java → Installed JREs**
   - Add your JDK 17 installation
4. **Window → Preferences → Maven**
   - Ensure Maven is configured correctly

---

## Phase 1 — Clone & Import in Eclipse

### Step 1: Get the Project

```bash
git clone <repository-url>
cd SterlingPay-Microservices
```

Or extract the ZIP and place at a known path (e.g., `C:\projects\SterlingPay-Microservices`).

### Step 2: Import into Eclipse

1. **File → Import → Maven → Existing Maven Projects**
2. Browse to the **SterlingPay-Microservices** root folder
3. All 7 modules appear with checkboxes — select all
4. Click **Finish**
5. Wait for Maven to download dependencies (~3–5 minutes on first run)

### Step 3: Verify Project Structure

```
SterlingPay-Microservices/
├── pom.xml                    ← Parent POM
├── common-library/
├── discovery-server/
├── config-server/
├── api-gateway/
├── user-service/
├── wallet-service/
├── transaction-service/
├── docker-compose.yml
├── init-db.sql
├── .env
└── README.md
```

---

## Phase 2 — Build Order

**CRITICAL**: Build in this exact order due to dependency chain.

### Option A: Build All at Once (Recommended)

```bash
cd SterlingPay-Microservices
mvn clean install -DskipTests
```

### Option B: Build Module by Module

```bash
# 1. Common Library (must be first — all services depend on it)
cd common-library && mvn clean install && cd ..

# 2. Discovery Server
cd discovery-server && mvn clean package -DskipTests && cd ..

# 3. Config Server
cd config-server && mvn clean package -DskipTests && cd ..

# 4. API Gateway
cd api-gateway && mvn clean package -DskipTests && cd ..

# 5. User Service
cd user-service && mvn clean package -DskipTests && cd ..

# 6. Wallet Service
cd wallet-service && mvn clean package -DskipTests && cd ..

# 7. Transaction Service
cd transaction-service && mvn clean package -DskipTests && cd ..
```

### Build in Eclipse

1. Right-click **SterlingPay-Microservices** (parent)
2. **Run As → Maven build...**
3. Goals: `clean install -DskipTests`
4. Click **Run**

---

## Phase 3 — Docker Deployment

### Step 1: Start Infrastructure Only (for local dev)

```bash
docker compose up -d mysql rabbitmq redis
```

Wait ~30 seconds for MySQL to initialize, then verify:

```bash
docker compose ps
docker logs sterlingpay-mysql
```

### Step 2: Run Full Stack with Docker

```bash
# Build all JARs first
mvn clean package -DskipTests

# Build Docker images and start everything
docker compose up --build
```

This starts all 9 containers in correct dependency order.

### Step 3: Verify All Containers Running

```bash
docker compose ps
```

Expected output:
```
NAME                        STATUS
sterlingpay-mysql           Up (healthy)
sterlingpay-rabbitmq        Up (healthy)
sterlingpay-redis           Up (healthy)
sterlingpay-discovery       Up (healthy)
sterlingpay-config          Up (healthy)
sterlingpay-gateway         Up (healthy)
sterlingpay-user            Up (healthy)
sterlingpay-wallet          Up (healthy)
sterlingpay-transaction     Up (healthy)
```

### Step 4: Stop All Services

```bash
docker compose down
# To also remove volumes (wipes data):
docker compose down -v
```

---

## Phase 4 — Running Locally (Without Docker)

### Step 1: Start Infrastructure via Docker

```bash
docker compose up -d mysql rabbitmq redis
```

### Step 2: Start Services (in order)

Open separate terminals or use Spring Boot Dashboard in Eclipse:

```bash
# Terminal 1 — Discovery Server
cd discovery-server && mvn spring-boot:run

# Terminal 2 — Config Server (wait for Eureka to start)
cd config-server && mvn spring-boot:run

# Terminal 3 — API Gateway
cd api-gateway && mvn spring-boot:run

# Terminal 4 — User Service
cd user-service && mvn spring-boot:run

# Terminal 5 — Wallet Service
cd wallet-service && mvn spring-boot:run

# Terminal 6 — Transaction Service
cd transaction-service && mvn spring-boot:run
```

### Using Spring Boot Dashboard (Eclipse)

1. **Window → Show View → Other → Spring → Spring Boot Dashboard**
2. All services appear in the list
3. Start them in order: discovery → config → gateway → user → wallet → transaction

---

## Phase 5 — Service URLs

| Service              | URL                                              |
|----------------------|--------------------------------------------------|
| **API Gateway**      | http://localhost:8080                            |
| Internal services    | Exposed only inside Docker network               |

### Swagger / OpenAPI URLs

| Service             | Swagger UI URL                                        |
|---------------------|-------------------------------------------------------|
| API Gateway (all)   | http://localhost:8080/swagger-ui.html                 |
| User Service        | http://localhost:8081/swagger-ui.html                 |
| Wallet Service      | http://localhost:8082/swagger-ui.html                 |
| Transaction Service | http://localhost:8083/swagger-ui.html                 |

### Actuator Health URLs

| Service             | Health URL                                            |
|---------------------|-------------------------------------------------------|
| API Gateway         | http://localhost:8080/actuator/health                 |
| User Service        | http://localhost:8081/actuator/health                 |
| Wallet Service      | http://localhost:8082/actuator/health                 |
| Transaction Service | http://localhost:8083/actuator/health                 |

---

## Phase 6 — API Testing with Postman

### Step 1: Register a User

**POST** `http://localhost:8080/auth/register`

```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "fullName": "John Doe",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "userId": 1,
    "username": "john_doe",
    "email": "john@example.com",
    "role": "USER",
    "expiresIn": 86400000
  }
}
```

Copy the `token` value — you'll use it for all subsequent requests.

### Step 2: Login

**POST** `http://localhost:8080/auth/login`

```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

### Step 3: Set Authorization Header

For all protected endpoints, add this header:
```
Authorization: Bearer <your-jwt-token>
```

### Step 4: Create Wallet

**POST** `http://localhost:8080/wallet/create/1`

Headers:
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Wallet created successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "walletNumber": "SPW0012345678901",
    "balance": 0.00,
    "currency": "USD",
    "active": true
  }
}
```

### Step 5: Add Money to Wallet

**POST** `http://localhost:8080/wallet/add-money`

Headers:
```
Authorization: Bearer <token>
```

Body:
```json
{
  "amount": 500.00,
  "description": "Initial deposit"
}
```

### Step 6: Check Balance

**GET** `http://localhost:8080/wallet/balance/1`

Headers:
```
Authorization: Bearer <token>
```

### Step 7: Register a Second User for Transfer

**POST** `http://localhost:8080/auth/register`

```json
{
  "username": "jane_doe",
  "email": "jane@example.com",
  "password": "SecurePass123",
  "fullName": "Jane Doe",
  "phone": "+9876543210"
}
```

Create wallet for user 2:
**POST** `http://localhost:8080/wallet/create/2`

### Step 8: Transfer Funds

**POST** `http://localhost:8080/transactions/transfer`

Headers:
```
Authorization: Bearer <john's-token>
```

Body:
```json
{
  "receiverUserId": 2,
  "amount": 100.00,
  "description": "Lunch money"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Transfer successful",
  "data": {
    "transactionId": "550e8400-e29b-41d4-a716-446655440000",
    "senderUserId": 1,
    "receiverUserId": 2,
    "amount": 100.00,
    "currency": "USD",
    "type": "TRANSFER",
    "status": "SUCCESS"
  }
}
```

### Step 9: Merchant Payment

**POST** `http://localhost:8080/transactions/payment`

Headers:
```
Authorization: Bearer <john's-token>
```

Body:
```json
{
  "merchantUserId": 2,
  "amount": 25.00,
  "description": "Coffee shop payment"
}
```

### Step 10: View Transaction History

**GET** `http://localhost:8080/transactions/history/1?page=0&size=10`

Headers:
```
Authorization: Bearer <token>
```

---

## Phase 7 — Postman Collection

Import this collection into Postman:

```json
{
  "info": {
    "name": "SterlingPay API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    { "key": "baseUrl", "value": "http://localhost:8080" },
    { "key": "token", "value": "" }
  ],
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Register",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/auth/register",
            "header": [{"key":"Content-Type","value":"application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\"username\":\"john_doe\",\"email\":\"john@example.com\",\"password\":\"SecurePass123\",\"fullName\":\"John Doe\",\"phone\":\"+1234567890\"}"
            }
          }
        },
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/auth/login",
            "header": [{"key":"Content-Type","value":"application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\"email\":\"john@example.com\",\"password\":\"SecurePass123\"}"
            }
          }
        }
      ]
    },
    {
      "name": "Wallet",
      "item": [
        {
          "name": "Create Wallet",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/wallet/create/1",
            "header": [{"key":"Authorization","value":"Bearer {{token}}"}]
          }
        },
        {
          "name": "Add Money",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/wallet/add-money",
            "header": [
              {"key":"Authorization","value":"Bearer {{token}}"},
              {"key":"Content-Type","value":"application/json"}
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"amount\":500.00,\"description\":\"Initial deposit\"}"
            }
          }
        },
        {
          "name": "Check Balance",
          "request": {
            "method": "GET",
            "url": "{{baseUrl}}/wallet/balance/1",
            "header": [{"key":"Authorization","value":"Bearer {{token}}"}]
          }
        }
      ]
    },
    {
      "name": "Transactions",
      "item": [
        {
          "name": "Transfer",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/transactions/transfer",
            "header": [
              {"key":"Authorization","value":"Bearer {{token}}"},
              {"key":"Content-Type","value":"application/json"}
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"receiverUserId\":2,\"amount\":100.00,\"description\":\"Lunch money\"}"
            }
          }
        },
        {
          "name": "Payment",
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/transactions/payment",
            "header": [
              {"key":"Authorization","value":"Bearer {{token}}"},
              {"key":"Content-Type","value":"application/json"}
            ],
            "body": {
              "mode": "raw",
              "raw": "{\"merchantUserId\":2,\"amount\":25.00,\"description\":\"Coffee shop\"}"
            }
          }
        },
        {
          "name": "Transaction History",
          "request": {
            "method": "GET",
            "url": "{{baseUrl}}/transactions/history/1?page=0&size=10",
            "header": [{"key":"Authorization","value":"Bearer {{token}}"}]
          }
        }
      ]
    }
  ]
}
```

---

## Troubleshooting Guide

### Build Issues

#### Problem: `common-library` not found
```
Could not resolve dependencies for project com.sterlingpay:user-service
```
**Fix:** Build `common-library` first:
```bash
cd common-library && mvn clean install && cd ..
```

#### Problem: Java version mismatch
```
Fatal error compiling: invalid target release: 17
```
**Fix:** Set JAVA_HOME:
```bash
# Windows
set JAVA_HOME=C:\Program Files\Java\jdk-17
# Linux/Mac
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk
```

#### Problem: Maven not found
```
'mvn' is not recognized as an internal or external command
```
**Fix:** Add Maven to PATH or use Eclipse's embedded Maven.

---

### Docker Issues

#### Problem: Port already in use
```
Bind for 0.0.0.0:8080 failed: port is already allocated
```
**Fix:** Find and stop the conflicting process:
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :8080
kill -9 <PID>
```

Or change the port in `docker-compose.yml`:
```yaml
ports:
  - "8090:8080"  # host:container
```

#### Problem: MySQL container won't start
```
[ERROR] Can't start server: Bind on TCP/IP port: Address already in use
```
**Fix:** Stop local MySQL first:
```bash
# Windows
net stop MySQL80
# Linux
sudo systemctl stop mysql
```

#### Problem: Services can't connect to each other
**Fix:** Ensure all services are on `sterlingpay-network`:
```bash
docker network inspect sterlingpay-network
```

#### Problem: Out of memory (8GB RAM laptop)
**Fix:** Add JVM memory limits to each service in `docker-compose.yml`:
```yaml
environment:
  JAVA_OPTS: "-Xmx256m -Xms128m"
```

Or add deploy limits:
```yaml
deploy:
  resources:
    limits:
      memory: 512M
```

---

### Runtime Issues

#### Problem: `401 Unauthorized` on all requests
**Fix:** Ensure the JWT token is included:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
```
Note: Token expires in 24 hours. Login again to get a new token.

#### Problem: `503 Service Unavailable` (Circuit Breaker open)
**Cause:** wallet-service is down when transaction-service tries to call it.
**Fix:**
1. Check wallet-service health: `GET http://localhost:8082/actuator/health`
2. Check circuit breaker state: `GET http://localhost:8082/actuator/circuitbreakers`
3. Restart wallet-service if needed

#### Problem: Feign client connection refused
```
feign.RetryableException: Connection refused
```
**Fix:** Ensure the target service is registered in Eureka: http://localhost:8761

#### Problem: Redis connection refused in wallet-service
**Fix:** Ensure Redis is running:
```bash
docker compose up -d redis
# Or locally:
redis-server
```

#### Problem: RabbitMQ connection refused
**Fix:**
```bash
docker compose up -d rabbitmq
# Wait 15 seconds, then restart dependent services
```

---

### Dependency Conflict Troubleshooting

#### Check effective POM
```bash
mvn help:effective-pom -pl user-service
```

#### Check dependency tree
```bash
mvn dependency:tree -pl user-service
```

#### Force re-download all dependencies
```bash
mvn clean install -U -DskipTests
```

#### Clear local Maven cache (nuclear option)
```bash
# Windows
rmdir /s /q %USERPROFILE%\.m2\repository\com\sterlingpay
# Linux/Mac
rm -rf ~/.m2/repository/com/sterlingpay
```

---

## Security Architecture

```
Client → API Gateway → JWT Validation Filter
                              │
                    ┌─────────▼──────────┐
                    │  Token Valid?       │
                    │  - Check signature  │
                    │  - Check expiry     │
                    └─────────┬──────────┘
                              │
                    ┌─────────▼──────────┐
                    │  Extract Claims:   │
                    │  - userId          │
                    │  - username        │
                    │  - role            │
                    └─────────┬──────────┘
                              │
                    ┌─────────▼──────────┐
                    │  Forward to        │
                    │  Service with:     │
                    │  Trusted user id   │
                    │  X-Username header │
                    │  X-Role header     │
                    └────────────────────┘
```

JWT Token payload:
```json
{
  "sub": "john_doe",
  "userId": 1,
  "email": "john@example.com",
  "role": "USER",
  "iat": 1700000000,
  "exp": 1700086400
}
```

---

## RabbitMQ Event Flow

```
Transaction Service
       │
       │  publishes TransactionCompletedEvent
       ▼
transaction.exchange  ──routing-key──▶  transaction.completed.queue
                                                │
                                                ▼
                                        WalletEventConsumer
                                        (in transaction-service)
                                        logs event, audits, etc.

Wallet Service
       │
       │  publishes WalletUpdatedEvent
       ▼
wallet.exchange  ──routing-key──▶  wallet.updated.queue
                                          │
                                          ▼
                                  WalletEventConsumer
                                  (can be extended for notifications)
```

RabbitMQ credentials are configured through `RABBITMQ_USER` and `RABBITMQ_PASSWORD`.
The management UI is intentionally not published on the host by the hardened Compose file.

---

## Resilience4j Circuit Breaker

Configuration (in `wallet-service.yml` via config-server):

```yaml
resilience4j:
  circuitbreaker:
    instances:
      user-service:
        sliding-window-size: 10        # last 10 calls tracked
        failure-rate-threshold: 50     # 50% failure opens circuit
        wait-duration-in-open-state: 5s # 5s before half-open
        permitted-number-of-calls-in-half-open-state: 3
```

States:
- **CLOSED** → Normal operation
- **OPEN** → Fallback method called, no real calls
- **HALF_OPEN** → Testing recovery with limited calls

Check circuit breaker state:
```
GET http://localhost:8082/actuator/circuitbreakers
GET http://localhost:8083/actuator/circuitbreakers
```

---

## Monitoring & Actuator Endpoints

| Endpoint                          | Description              |
|-----------------------------------|--------------------------|
| `/actuator/health`                | Service health status    |
| `/actuator/info`                  | Service info             |
| `/actuator/metrics`               | All metrics              |
| `/actuator/metrics/jvm.memory.used` | JVM memory usage       |
| `/actuator/circuitbreakers`       | Circuit breaker states   |
| `/actuator/gateway/routes`        | Gateway routes (gateway) |

---

## Common Ports Reference

| Port  | Service              |
|-------|----------------------|
| 3306  | MySQL                |
| 5672  | RabbitMQ AMQP        |
| 6379  | Redis                |
| 8080  | API Gateway          |
| 8081  | User Service         |
| 8082  | Wallet Service       |
| 8083  | Transaction Service  |
| 8761  | Eureka Dashboard     |
| 8888  | Config Server        |
| 15672 | RabbitMQ Management  |

---

## Project Conventions

- **Package structure**: `com.sterlingpay.<service>.<layer>`
- **Response format**: Always `ApiResponse<T>` wrapper
- **Error codes**: Defined in `ErrorCodes` constants class
- **Database**: Each service owns its own database (no cross-DB joins)
- **Communication**: Synchronous via OpenFeign, async via RabbitMQ
- **Security**: JWT validated at gateway, user info forwarded as headers
- **Caching**: Redis for wallet balance (10-min TTL, evicted on write)
- **Transactions**: Pessimistic locking for wallet debit/credit operations
- **Logging**: SLF4J + Logback, INFO in prod, DEBUG in dev

---

## License

This project is for educational and portfolio purposes.
Built as a demonstration of enterprise-grade Spring Boot microservices.
