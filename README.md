# Rwanda Farm Guide 🌱

A seasonal farming guidance app for Rwanda. Helps farmers receive personalized crop recommendations based on their region, season, and farm profile.

## Features

- **Authentication** - JWT-based auth with FARMER and ADMIN roles
- **Farmer Profile** - Manage farm details, irrigation type, region
- **Plot Management** - Track multiple plots with size and soil type
- **Seasonal Recommendations** - Get crop suggestions based on current season and region
- **Task Plans** - Weekly task schedules for each crop recommendation
- **Notifications** - Receive alerts for upcoming tasks and advisories
- **Admin Portal** - Manage seasons, crops, crop rules, and advisories

## Tech Stack

### Backend

- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- JWT Authentication
- Swagger API Documentation

### Frontend

- React 18 + TypeScript
- Vite 5
- Tailwind CSS
- Zustand (state management)
- React Router DOM

### Shared

- Zod (validation schemas)
- TypeScript types/interfaces

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- pnpm (recommended) or npm

## Getting Started

### 1. Clone and Install

```bash
# Clone the repository
cd agroapp

# Install dependencies
pnpm install
# or
npm install
```

### 2. Database Setup

```bash
# Create a PostgreSQL database
createdb rwandafarm

# Configure environment
cd apps/api
cp .env.example .env
# Edit .env with your database connection string
```

Update `apps/api/.env`:

```
DATABASE_URL="postgresql://user:password@localhost:5432/rwandafarm"
JWT_SECRET="your-super-secret-jwt-key"
PORT=3001
```

### 3. Run Migrations & Seed

```bash
cd apps/api

# Run Prisma migrations
npx prisma migrate dev --name init

# Seed the database
npx prisma db seed
```

### 4. Start Development Servers

```bash
# Start API (from apps/api)
pnpm dev
# or
npm run dev

# In another terminal, start Web (from apps/web)
cd apps/web
pnpm dev
# or
npm run dev
```

### 5. Access the Application

- **Web App**: http://localhost:5173
- **API**: http://localhost:3001
- **API Docs**: http://localhost:3001/docs

### Default Credentials

After seeding, you can login with:

**Admin:**

- Email: `admin@rwandafarm.rw`
- Password: `admin123`

**Test Farmer:**

- Email: `farmer@example.com`
- Password: `farmer123`

## Project Structure

```
agroapp/
├── apps/
│   ├── api/                 # Express API server
│   │   ├── prisma/          # Database schema & migrations
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── config/      # Database & Swagger config
│   │       ├── middleware/  # Auth, validation, error handling
│   │       └── routes/      # API route handlers
│   │
│   └── web/                 # React frontend
│       └── src/
│           ├── layouts/     # Farmer & Admin layouts
│           ├── lib/         # API client
│           ├── pages/       # Page components
│           └── store/       # Zustand stores
│
└── packages/
    └── shared/              # Shared types & schemas
        └── src/
            ├── types.ts     # TypeScript interfaces
            └── schemas.ts   # Zod validation schemas
```

## API Endpoints

### Authentication

- `POST /auth/register` - Register new farmer
- `POST /auth/login` - Login
- `GET /auth/me` - Get current user

### Farmer

- `GET/POST/PUT /farm-profile` - Farm profile management
- `GET/POST/PUT/DELETE /plots` - Plot management
- `GET /seasons/current` - Get current season
- `GET/POST /recommendations` - Crop recommendations
- `GET /task-plans` - Get task plans
- `GET /notifications` - Get notifications

### Admin

- `GET /admin/stats` - Dashboard statistics
- `GET/POST/PUT/DELETE /admin/seasons` - Season management
- `GET/POST/PUT/DELETE /admin/crops` - Crop management
- `GET/POST/PUT/DELETE /admin/crop-rules` - Crop rule management
- `GET/POST/PUT/DELETE /admin/advisories` - Advisory management
- `POST /admin/advisories/:id/publish` - Publish advisory

## Seed Data

The seed script creates:

- 1 Admin user
- 1 Test farmer with profile and plots
- 3 Seasons (Season A, B, C)
- 12 Crops (maize, beans, rice, potatoes, etc.)
- Crop rules for 5 regions
- Sample task plan templates

## Development

### Generate Prisma Client

```bash
cd apps/api
npx prisma generate
```

### Reset Database

```bash
cd apps/api
npx prisma migrate reset
```

### View Database

```bash
cd apps/api
npx prisma studio
```

## License

MIT
# agro
