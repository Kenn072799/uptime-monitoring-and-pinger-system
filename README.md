# UptimeMonitor

A full-stack uptime monitoring platform that automatically pings your deployed services to keep them alive on free-tier hosting (e.g. Render), tracks response times, and alerts you when something goes down.

---

## Features

- **Auto-ping scheduler** — keeps free-tier services awake with configurable ping intervals
- **Real-time dashboard** — total services, online/offline counts, average response time
- **Response time charts** — visualise latency trends over time
- **Uptime percentage** — calculated from full ping history
- **Failure detection** — marks a service DOWN only after consecutive failures
- **Email alerts** — notified via Gmail SMTP when a service goes down or recovers
- **Public status page** — shareable `/status` page, no login required
- **Team system** — developers can create teams and share service visibility
- **Role-based access** — Admin (full control) and Developer (own + team services)
- **JWT authentication** — secure login with 1-day token expiry
- **Rate limiting** — protects the API from abuse
- **SSRF protection** — blocks pings to internal/private IP ranges

---

## Tech Stack

| Layer         | Technology                                              |
| ------------- | ------------------------------------------------------- |
| Frontend      | React 19, Vite, TailwindCSS v4, Framer Motion, Recharts |
| Backend       | ASP.NET Core Web API (.NET 10)                          |
| Database      | PostgreSQL (Neon serverless free tier)                  |
| Auth          | JWT Bearer tokens                                       |
| Email         | MailKit + Gmail SMTP                                    |
| Frontend host | Vercel                                                  |
| Backend host  | Render (Docker)                                         |

---

## Project Structure

```
project/
├── backend/                  # ASP.NET Core Web API
│   ├── Controllers/          # AuthController, ServiceController, TeamsController …
│   ├── Data/                 # AppDbContext, EF Core migrations
│   ├── DTOs/                 # Request / response records
│   ├── Models/               # User, MonitoredService, Team, MonitoringLog …
│   ├── Services/             # PingService, AlertService, TokenService
│   ├── Workers/              # PingWorkerService (IHostedService)
│   ├── Dockerfile            # Docker image for Render
│   └── appsettings.json      # Config template (no secrets)
└── frontend/                 # React + Vite SPA
    ├── src/
    │   ├── components/       # Navbar, ServiceCard, StatusBadge, Skeleton …
    │   ├── context/          # AuthContext (JWT + role)
    │   ├── pages/            # Dashboard, Services, MyTeam, Users, Login …
    │   └── services/api.js   # Axios client
    ├── vercel.json           # SPA rewrite rule
    └── .env.example          # Env var template
```

---

## Getting Started (Local)

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)
- A [Neon](https://neon.tech) PostgreSQL database (free tier)

### Backend

```bash
cd backend

# Copy the config template and fill in your values
cp appsettings.json appsettings.Development.json
# Edit appsettings.Development.json with your DB connection string and JWT secret
```

`appsettings.Development.json` (fill in your values — this file is git-ignored):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=...;Database=neondb;Username=...;Password=...;SSL Mode=Require;Trust Server Certificate=true"
  },
  "Jwt": {
    "Secret": "your-32-char-minimum-secret-here",
    "Issuer": "UptimeMonitorAPI",
    "Audience": "UptimeMonitorClient"
  },
  "Cors": {
    "AllowedOrigins": ["http://localhost:5173"]
  }
}
```

```bash
dotnet run
# API is available at http://localhost:5064
```

### Frontend

```bash
cd frontend
npm install

# No .env needed for local dev — Vite proxy forwards /api to localhost:5064
npm run dev
# App is available at http://localhost:5173
```

---

## Deployment

### Backend → Render (Docker)

1. Push the repo to GitHub
2. [Render dashboard](https://dashboard.render.com) → **New Web Service** → connect repo
3. **Environment**: Docker
4. **Dockerfile path**: `./backend/Dockerfile`
5. Set environment variables in Render dashboard:

| Variable                               | Value                              |
| -------------------------------------- | ---------------------------------- |
| `ConnectionStrings__DefaultConnection` | Your Neon connection string        |
| `Jwt__Secret`                          | A strong random secret (32+ chars) |
| `Cors__AllowedOrigins__0`              | `https://your-app.vercel.app`      |
| `Email__Enabled`                       | `true` (optional)                  |
| `Email__Username`                      | Your Gmail address                 |
| `Email__Password`                      | Your Gmail app password            |
| `Email__FromAddress`                   | Your Gmail address                 |
| `Email__AlertRecipient`                | Address to send alerts to          |

### Frontend → Vercel

1. [Vercel dashboard](https://vercel.com) → **Import Project** → connect repo
2. **Root Directory**: `frontend`
3. **Framework**: Vite (auto-detected)
4. Add environment variable:

| Variable       | Value                                      |
| -------------- | ------------------------------------------ |
| `VITE_API_URL` | `https://your-render-service.onrender.com` |

5. Deploy — `vercel.json` handles SPA routing automatically

---

## API Endpoints

| Method | Endpoint                  | Access            |
| ------ | ------------------------- | ----------------- |
| POST   | `/api/auth/register`      | Public            |
| POST   | `/api/auth/login`         | Public            |
| GET    | `/status`                 | Public            |
| GET    | `/api/services`           | Authenticated     |
| POST   | `/api/services`           | Admin, Developer  |
| PUT    | `/api/services/{id}`      | Owner, Admin      |
| DELETE | `/api/services/{id}`      | Owner, Admin      |
| GET    | `/api/services/{id}/logs` | Authenticated     |
| GET    | `/api/dashboard`          | Authenticated     |
| GET    | `/api/teams/my`           | Developer         |
| POST   | `/api/teams`              | Admin, Developer  |
| POST   | `/api/teams/{id}/members` | Team owner, Admin |
| GET    | `/api/users`              | Admin             |
| PUT    | `/api/users/{id}/role`    | Admin             |
| PUT    | `/api/users/{id}/team`    | Admin             |
| DELETE | `/api/users/{id}`         | Admin             |

---

## Visibility Rules

| Role      | Team      | Can see                |
| --------- | --------- | ---------------------- |
| Admin     | —         | All services           |
| Developer | In a team | Team members' services |
| Developer | No team   | Own services only      |

---

## Security

- Passwords hashed with BCrypt
- JWT tokens with configurable expiry
- SSRF protection — blocks pings to `localhost`, `127.x`, `10.x`, `172.16.x`, `192.168.x`
- IP rate limiting (100 req/min general, 10/5min for login)
- CORS restricted to configured origins
- Secrets stored in environment variables — never in source code

---

## License

MIT
