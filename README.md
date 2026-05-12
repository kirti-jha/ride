# Chalo

Chalo is a two-part ride-booking app:

- `frontend`: React + Vite client
- `Backend`: Express + MongoDB + Socket.IO API

## What you need

- Node.js 18 or newer
- npm
- MongoDB running locally or a hosted MongoDB connection string
- A Google Maps API key for the backend services
- A Google Maps browser API key for the frontend map widget

## Demo mode

The app now includes a presentation-friendly demo mode. If MongoDB or Google Maps are not available, the backend can fall back to seeded in-memory data and mock map responses.

Seeded demo accounts:

- Rider: `demo.user@chalo.app` / `password123`
- Captain: `demo.captain@chalo.app` / `password123`

## Environment setup

Create these files before starting the app:

### `Backend/.env`

Copy from `Backend/.env.example`.

```env
PORT=3000
DB_CONNECT=mongodb://127.0.0.1:27017/chalo
JWT_SECRET=replace-with-a-strong-secret
GOOGLE_MAPS_API=replace-with-your-server-side-google-maps-key
FRONTEND_URL=http://localhost:5173
DEMO_MODE=true
```

### `frontend/.env`

Copy from `frontend/.env.example`.

```env
VITE_BASE_URL=http://localhost:3000
VITE_GOOGLE_MAPS_API_KEY=replace-with-your-browser-google-maps-key
```

## Install dependencies

```powershell
npm install
npm --prefix Backend install
npm --prefix frontend install
```

## Run the app

Open two terminals.

### Terminal 1

```powershell
npm run dev:backend
```

### Terminal 2

```powershell
npm run dev:frontend
```

The frontend runs on `http://localhost:5173` and the backend runs on `http://localhost:3000`.

## Notes

- The browser will ask for geolocation permission for live tracking.
- The maps, autocomplete, and fare flow need working Google Maps API access.
- In demo mode, the app uses seeded demo accounts and mock map responses.
