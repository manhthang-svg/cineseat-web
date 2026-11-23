# CineVault Web

React + TypeScript + Vite frontend for the ticketing system.

## Local development

1. Start the Spring Boot backend on port `8080`.
2. Install dependencies with `npm install`.
3. Start Vite with `npm run dev`.
4. Open `http://localhost:5173`.

Vite proxies `/api` requests to `http://localhost:8080`. To use another API URL,
copy `.env.example` to `.env.local` and update `VITE_API_BASE_URL`.

## Verification

```bash
npm run typecheck
npm run build
```
