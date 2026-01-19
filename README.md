# ⚽ Football Manager API

A robust backend system for a fantasy football manager game where users can manage squads, buy and sell players, and compete in a dynamic transfer market. Built with modern technologies and scalable architecture.

---

## 🎯 Overview

Football Manager API provides a complete backend solution for fantasy football management. Users register to receive an auto-generated squad, manage their team budget, and participate in a live transfer market with real-time pricing and transaction rules.

---

## ✨ Key Features

### 🔐 Authentication & User Management
- **Unified Auth Endpoint**: Single `/auth` route handles both login and registration.
- **Smart Flow Detection**:
    - Existing users → Automatic login with password verification.
    - New users → Registration with password confirmation.
- **Security**: JWT tokens with bcrypt password hashing.

### 👥 Team Management
- **Automatic Squad Generation**:
    - Triggered asynchronously after registration using **Bull queues (Redis)**.
    - Non-blocking background processing for optimal performance.
- **Initial Squad Configuration**:
    - Starting budget: **$5,000,000**.
    - **20 players** distributed by position:
        - 3 Goalkeepers
        - 6 Defenders
        - 6 Midfielders
        - 5 Attackers
- **Player Attributes**:
    - Randomly generated names.
    - Age range: 18–33 years.
    - Dynamic market valuations.

### 💰 Transfer Market & Economy
- **Market Operations**:
    - List players for sale (`POST /market/sell`).
    - Remove listings (`DELETE /market/sell`).
    - Purchase available players (`POST /market/buy`).
- **Advanced Search & Filtering**:
    - Filter by team name.
    - Search by player name.
    - Set maximum price limits.
- **Transaction System**:
    - Buyer pays 100% of listed price.
    - Seller receives **95%** (5% platform fee).
    - All operations wrapped in atomic database transactions.
- **Business Rules**:
    - Maximum squad size: **25 players**.
    - Minimum players required to sell: **15**.
    - Self-purchasing prevented.
    - Budget validation on purchases.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Runtime** | Node.js |
| **Framework** | NestJS |
| **Database** | PostgreSQL 15 |
| **ORM** | Prisma |
| **Caching & Queues** | Redis + Bull |
| **Containerization** | Docker & Docker Compose |
| **Testing** | Jest & Supertest (E2E) |
| **API Documentation** | Swagger (OpenAPI) |

---

## ⏱️ Time Report

Breakdown of time spent on each section of the challenge.

| Section | Time Spent | Details |
| :--- |:-----------| :--- |
| **Project Init & Infrastructure** | 0.5 hr     | Docker Compose setup (Postgres, Redis), NestJS scaffolding. |
| **Database Design** | 0.5 hrs    | Prisma Schema modeling (User, Team, Player), Enums, Relations. |
| **Authentication Module** | 0.5 hrs    | Implementing "Single Flow" logic, JWT strategy, Guards. |
| **Team Module (Async Queue)** | 0.5 hrs    | Setting up Bull/Redis, writing the Player Generator algorithm. |
| **Transfer Market Logic** | 1.0 hrs    | Implementing transaction rules ($ transaction), filters, limits (15-25), and 95% price logic. |
| **Testing (E2E)** | 1.0 hrs    | Writing the full E2E suite to verify all requirements and fix bugs. |
| **Documentation & Refactor** | 1.0 hr     | Swagger Decorators, README, Code cleanup. |
| **Total** | **~5 hrs** | |

---

## 🚀 Getting Started

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd football-manager
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   Update the `.env` file with your configuration if needed.

3. **Start the application**
   ```bash
   docker compose up -d
   ```

4. **Run database migrations**
   ```bash
   docker compose exec fm_api npx prisma migrate deploy
   ```

5. **Access the application**
    - API: `http://localhost:3000`
    - Swagger Documentation: `http://localhost:3000/api`

---


## 🧪 Testing

### Run all tests
```bash
docker compose fm_api app npm test
```

### Run E2E tests
```bash
docker compose exec fm_api npm run test:e2e
```

### Run tests with coverage
```bash
docker compose exec fm_api npm run test:cov
```

## 🏗️ Architecture Highlights

### Microservices-Ready Design
- Modular NestJS architecture
- Service-based separation of concerns
- Queue-based async processing for scalability

### Database Design
- Prisma schema with relational integrity
- Optimized indexes for common queries
- Transaction support for atomic operations

### Background Processing
- Bull queue system for async tasks
- Redis-backed job management
- Prevents API blocking during squad generation

---
## 📦 Project Structure

```
football-manager/
├── src/
│   ├── auth/           # Authentication module
│   ├── team/           # Team management module
│   ├── market/       # Transfer market module
│   ├── prisma/         # Database service
│   └── main.ts         # Application entry point
├── prisma/
│   └── schema.prisma   # Database schema
├── test/               # E2E tests
├── docker-compose.yml  # Container orchestration
└── package.json        # Dependencies
```
