# Civic Issue Management Platform

[![React](https://img.shields.io/badge/React-18.3.1-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5.3-blue.svg)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.1-blue.svg)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)](https://nodejs.org/)

## Overview

This repository contains a full-stack civic issue management platform that helps citizens report issues, enables municipal staff to manage tickets, and provides analytics and transparency tooling for administrators. The project includes a React + TypeScript frontend and an Express + MongoDB backend, both of which are already implemented in this codebase.

## Implemented Features

### Citizen Experience
- **Guided issue reporting**: Multi-step workflow with AI category hints, severity selection, map pinning, media uploads, and voice transcription fallback (`src/pages/Report.tsx`, `src/utils/tickets.ts`, `backend/routes/transcribe.js`).
- **AI civic assistant**: Conversational flow that analyses images, captures location context, and auto-submits structured issues (`src/pages/AIChat.tsx`, `backend/routes/aiAgent.js`).
- **City-wide visibility**: Interactive map for browsing issues, search, clustering, and proximity filtering (`src/pages/CityMap.tsx`).
- **Status tracking**: Self-service ticket lookup with progress timeline, routing insights, and volume analytics (`src/pages/TrackStatus.tsx`, `backend/routes/issues.js`).
- **Citizen dashboard & profile**: Personal stats, achievements, preferences, and quick actions (`src/pages/Dashboard.tsx`, `src/pages/Profile.tsx`).
- **Community engagement**: Social feed, events, volunteer tooling, and moderation-ready API hooks (`src/pages/Community.tsx`, `backend/routes/community.js`).
- **Gamification**: Leaderboards, badge gallery, streak tracking, and points tallies (`src/pages/Leaderboard.tsx`, `src/components/gamification/Leaderboard.tsx`, `backend/routes/gamification.js`).

### Staff & Operations
- **Operations command center**: Assignment snapshots, IoT alert counts, ward map, and quick navigation for staff roles (`src/pages/StaffDashboard.tsx`).
- **Assignment management**: Bulk issue filtering, status updates, notes, and assignee routing (`src/pages/StaffAssignments.tsx`).
- **Ward management**: KPI overview, ward-level analytics, and navigation helpers (`src/pages/WardManagement.tsx`).
- **Notifications hub**: Real-time alert acknowledgement and filtering for municipal teams (`src/pages/StaffNotifications.tsx`).
- **SLA monitoring**: Breach tracking, timeline insights, and escalation workflows (`src/pages/SLADashboard.tsx`).
- **Cluster dashboards**: Macro-level demand and supply views with simple and advanced clustering (`src/pages/SimpleClusterDashboard.tsx`, `src/pages/ClusterDashboard.tsx`).

### Analytics & Transparency
- **Executive analytics**: Multi-level charts, KPI cards, and predictive insights for departments (`src/pages/Analytics.tsx`).
- **Advanced analytics center**: Deep dives, configurable widgets, and AI-generated recommendations (`src/pages/AnalyticsCenter.tsx`, `src/pages/EnhancedAnalytics.tsx`).
- **Transparency portal**: Budget utilisation, public hearings, RTI tracking, and open data exports (`src/pages/Transparency.tsx`).
- **Home & marketing experience**: Animated hero sections, impact metrics, and how-it-works narratives (`src/pages/Home.tsx`, `src/components/sections/*`).

### IoT, AI & Platform Services
- **IoT observability**: Device grid, fill levels, AQI trends, and simulated telemetry updates (`src/pages/IoTDashboard.tsx`, `src/components/iot/IoTDashboard.tsx`, `backend/routes/iot.js`).
- **Real-time infrastructure**: Socket.IO rooms for ward- and issue-level updates, optimistic UI hints, and notification broadcasting (`backend/server.js`).
- **Issue lifecycle APIs**: Reporting, clustering, automated routing, tracking, and seeding utilities (`backend/routes/issues.js`, `backend/utils/locationClustering.js`).
- **Authentication & authorization**: JWT cookie auth, persistence with Zustand, and route guards across citizen and staff roles (`backend/routes/auth.js`, `src/store/useStore.ts`, `src/components/auth/*`).
- **External services**: Gemini multimodal analysis, Deepgram transcription fallback, cloud-ready upload pipeline, and environment-driven configuration (`backend/routes/aiAgent.js`, `backend/routes/transcribe.js`, `backend/middleware/upload.js`).

## High-Level Architecture

```
frontend/ (React + Vite)
├── src/
│   ├── pages/            # Feature pages (Report, Dashboard, AIChat, Analytics, Community, etc.)
│   ├── components/       # Reusable UI, layout, and feature modules
│   ├── store/            # Zustand global store
│   └── utils/            # Helpers (i18n, API wrappers, mapping utilities)
└── public/

backend/ (Express API)
├── server.js             # App bootstrap, sockets, route wiring
├── routes/               # Auth, issues, analytics, iot, ai-agent, community, etc.
├── models/               # Mongoose schemas for users, issues, posts, devices
├── middleware/           # Auth, uploads, error handling
└── utils/                # AI integration, notifications, clustering
```

## Project Structure Snapshot

```
frontend/src/
├── App.tsx
├── pages/
│   ├── Home.tsx
│   ├── Report.tsx
│   ├── Dashboard.tsx
│   ├── AIChat.tsx
│   ├── IoTDashboard.tsx
│   ├── Analytics.tsx
│   ├── Transparency.tsx
│   ├── Community.tsx
│   ├── Leaderboard.tsx
│   ├── TrackStatus.tsx
│   └── Staff*.tsx (management tooling)
├── components/
│   ├── auth/ (ProtectedRoute, RoleRoute)
│   ├── effects/ (ParticleBackground)
│   ├── gamification/ (Leaderboard widgets)
│   ├── iot/ (IoTDashboard)
│   ├── sections/ (Hero, FeatureGrid, StatsCounter)
│   └── ui/ (GlassCard, inputs)
└── store/useStore.ts (Zustand persistence, auth, analytics state)

backend/
├── routes/
│   ├── auth.js
│   ├── issues.js
│   ├── analytics.js
│   ├── gamification.js
│   ├── community.js
│   ├── aiAgent.js
│   ├── transcribe.js
│   ├── iot.js
│   └── staff*.js
├── models/ (Issue, User, CommunityPost, IoTDevice, etc.)
├── middleware/ (auth, upload, error handler)
└── utils/ (aiIntegration, notifications, clustering helpers)
```

## Prerequisites

- Node.js 18+
- npm 8+ (or yarn/pnpm)
- MongoDB connection string (optional; the backend falls back to an in-memory mock DB if `MONGODB_URI` is absent).

## Setup Instructions

### Frontend

```bash
cd <project-root>
npm install
npm run dev
# App available at http://localhost:5173
```

Key environment variables (optional) can be defined in `.env` (e.g., `VITE_API_URL` to point to the backend).

### Backend

```bash
cd backend
npm install
npm run dev
# API served at http://localhost:5000
```

Environment variables used by `backend/server.js`:

- `PORT`: API port (default `5000`)
- `MONGODB_URI`: MongoDB connection string (falls back to mock DB when missing)
- `JWT_SECRET`: Token signing secret
- `GOOGLE_API_KEY`: Required for Gemini-based AI assistant (`backend/routes/aiAgent.js`)
- `DEEPGRAM_API_KEY`: Optional; enables real transcription in `backend/routes/transcribe.js`
- `FRONTEND_URL`: CORS origin allowed (defaults to `http://localhost:5173`)


```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/civic-platform
JWT_SECRET=change-me
FRONTEND_URL=http://localhost:5173
GOOGLE_API_KEY=your-google-key
DEEPGRAM_API_KEY=your-deepgram-key
```

## Running Tests

- Frontend: add unit tests as needed (testing setup not bundled).
- Backend: Jest + Supertest scaffolding available via `npm test` inside `backend/`.

## Notable Integrations

- **Leaflet** map and OpenStreetMap geocoding for location search (`src/pages/Report.tsx`, `src/pages/CityMap.tsx`).
- **Socket.IO** for live updates between staff panels and citizen dashboards (`backend/server.js`).
- **AI classification** with Gemini fallback strategies plus manual routing (`backend/routes/aiAgent.js`).
- **Voice transcription fallback** returning helpful guidance when Deepgram key is missing (`backend/routes/transcribe.js`).
- **Clustering & routing utilities** powering issue prioritization and status tracking (`backend/utils/locationClustering.js`, `src/pages/TrackStatus.tsx`).


## Contributing

- Fork and branch conventions: `feature/<name>`.
- Run `npm run lint` (frontend) and ensure backend tests succeed before PRs.
- Avoid committing secrets; leverage `.env.example` for local configuration guidance.

## License

This project is distributed under the MIT License. See `LICENSE` for details.

## Support

- Issue tracker: GitHub Issues
- For API/environment questions, review `PROJECT_DOCUMENTATION.md` and `DEPLOYMENT.md` in the repository root.
