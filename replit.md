# StegoGuard - Steganography Detection System

## Overview

StegoGuard is a full-stack web application for detecting steganography (hidden data) in digital images. Users upload images through a cybersecurity-themed dashboard, and the system analyzes them for hidden content using simulated deep learning techniques. The app classifies images as "clean" or "stego" (containing hidden data), assigns risk scores, and maintains a history of all scans with aggregate system statistics.

The application follows a monorepo structure with a React frontend, Express backend, and PostgreSQL database. The analysis pipeline is currently simulated on the server side (not a real ML model), but the architecture is designed to be swapped with a real Python-based deep learning service in the future.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Directory Structure
- `client/` — React frontend (Vite-based SPA)
- `server/` — Express backend API
- `shared/` — Shared types, schemas, and API route contracts used by both client and server
- `migrations/` — Drizzle-generated database migration files
- `scripts/` — Utility scripts (e.g., database seeding)
- `attached_assets/` — Reference documents and requirements

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Bundler**: Vite with HMR support
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state (caching, refetching, mutations)
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming, dark-mode-only cyber security aesthetic
- **Animations**: Framer Motion for scan animations and transitions
- **Charts**: Recharts (used for risk score gauges on scan details page)
- **Icons**: Lucide React
- **File Upload**: react-dropzone for drag-and-drop image upload
- **Fonts**: Inter (sans), Space Mono (mono), Orbitron (display/headers)

### Key Pages
- `/` — Dashboard with upload zone, live feed of recent scans, and system stats
- `/scans/:id` — Detailed scan results with risk gauge, metadata, and verdict
- `/history` — Filterable/searchable scan history
- `/settings` — System configuration UI (detection sensitivity, thresholds)

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript (executed via tsx)
- **API Pattern**: RESTful JSON API under `/api/*`
- **File Upload**: Multer with memory storage, 5MB limit, saves to `client/public/uploads/`
- **Shared API Contract**: Route definitions and Zod schemas in `shared/routes.ts` ensure type safety between client and server
- **Analysis**: Currently simulated — `analyzeImageSimulation()` function in routes.ts generates mock analysis results. Designed to be replaced with a real ML service call.
- **Build**: Custom build script using esbuild for server and Vite for client. Production output goes to `dist/`.

### API Endpoints
- `POST /api/scans/upload` — Upload an image for analysis (multipart/form-data)
- `GET /api/scans` — List all scans (newest first)
- `GET /api/scans/:id` — Get a specific scan's details
- `GET /api/scans/stats` — Get aggregate system statistics (total scans, blocked threats, avg risk score, recent alerts)

### Data Storage
- **Database**: PostgreSQL (required, connection via `DATABASE_URL` env var)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema-to-validation integration
- **Schema**: Single `scans` table defined in `shared/schema.ts` with fields for filename, file URL, file size, MIME type, verdict (clean/stego), risk level, risk score, confidence, analysis method, metadata (JSONB), blocked status, and timestamp
- **Migrations**: Managed via `drizzle-kit push` (schema push approach, not migration files)
- **Storage Layer**: `server/storage.ts` exports a `DatabaseStorage` class implementing `IStorage` interface, instantiated as singleton `storage`

### Schema Details (scans table)
| Column | Type | Description |
|--------|------|-------------|
| id | serial PK | Auto-increment ID |
| filename | text | Original uploaded filename |
| fileUrl | text | Path to stored file |
| fileSize | integer | File size in bytes |
| mimeType | text | MIME type of uploaded file |
| verdict | text | 'clean' or 'stego' |
| riskLevel | text | 'low', 'medium', 'high', 'critical' |
| riskScore | integer | 0-100 risk score |
| confidence | integer | 0-100 model confidence |
| analysisMethod | text | Name of analysis method used |
| metadata | jsonb | Image metadata (dimensions, channels, entropy, etc.) |
| isBlocked | boolean | Whether the file was blocked |
| createdAt | timestamp | Auto-set creation time |

### Dev vs Production
- **Development**: Vite dev server with HMR proxied through Express, uses `server/vite.ts`
- **Production**: Client built to `dist/public`, server bundled to `dist/index.cjs` via esbuild, static files served by Express from `dist/public`

## Unique Value Proposition (Differentiation)
Compared to standard steganography tools (like StegHide or online decoders), StegoGuard offers:
- **Multi-Format Support**: Single interface for images, audio, video, and PDF analysis.
- **Real-Time Forensic Metrics**: Provides raw entropy and bit-plane variance data, not just a pass/fail.
- **Auto-Sanitization**: A "one-click" workflow to strip hidden payloads while preserving file integrity.
- **Privacy-Centric Compliance**: Automatically purges "Clean" history after 24 hours to minimize data footprint.
- **Cyber-Security Dashboard**: Aggregated stats and live threat feeds for enterprise-level monitoring.

### Required Services
- **PostgreSQL Database**: Required. Connection string provided via `DATABASE_URL` environment variable. Used with `connect-pg-simple` for potential session storage and Drizzle ORM for data access.

### Key npm Packages
- `drizzle-orm` + `drizzle-kit` + `drizzle-zod` — Database ORM, migration tooling, and schema validation
- `express` v5 — HTTP server framework
- `multer` — Multipart file upload handling
- `@tanstack/react-query` — Async state management on the client
- `recharts` — Data visualization (risk gauges)
- `framer-motion` — UI animations
- `react-dropzone` — File drag-and-drop
- `wouter` — Client-side routing
- `zod` — Runtime schema validation (shared between client and server)
- `date-fns` — Date formatting utilities
- `nanoid` — Unique ID generation

### Replit-Specific Plugins
- `@replit/vite-plugin-runtime-error-modal` — Runtime error overlay in dev
- `@replit/vite-plugin-cartographer` — Dev tooling (dev only)
- `@replit/vite-plugin-dev-banner` — Dev banner (dev only)

### File Storage
- Uploaded images are saved to `client/public/uploads/` on disk and served as static assets. This is a local filesystem approach — no cloud storage integration.