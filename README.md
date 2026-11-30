## Daybook
# What Did I Actually Do Today?

A private daily activity journal with a time distribution chart and an hour-by-hour timeline. Each account sees only its own activities.

## What is included

- Account creation, sign-in, and sign-out.
- Password hashing and server-side sessions stored in MongoDB.
- Per-account activity storage, with category, day, start and finish times, and an optional note.
- Input validation, login rate limiting, same-origin checks, and secure session cookies.
- A responsive dashboard with a daily timeline and category breakdown.

## Connect MongoDB

The app needs MongoDB and its backend before accounts and activities can persist. The browser never receives the MongoDB connection string. The Express server connects to MongoDB and keeps the database credentials server-side.

1. Create a MongoDB database and database user. In Atlas, allow network access from the machine or server that will run this app.
2. Copy `.env.example` to `.env` and fill in `MONGODB_URI` with the connection string from your database provider.
3. Replace `SESSION_SECRET` with a random secret of at least 32 characters. Keep `.env` private; it is ignored by Git.
4. Keep `APP_ORIGIN` set to the exact origin that serves the web app. For local development, use `http://localhost:5173`.
5. Start the app with `npm run dev`.

MongoDB creates the `users`, `activities`, and `sessions` collections when the server starts. The server creates the required indexes automatically. New accounts are created from the sign-in screen using a password of at least 12 characters.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```sh
npm install
cp .env.example .env
# Set MONGODB_URI and SESSION_SECRET in .env
npm run dev
```

Vite serves the web app on `http://localhost:5173` and proxies `/api` requests to the backend on port 3000. To create a production build, run `npm run build`; start the backend with `npm start` and set `NODE_ENV=production` and `APP_ORIGIN` to the deployed app's exact HTTPS origin.

## Security and routing notes

- Authentication uses an HTTP-only, same-site session cookie; passwords are hashed before they reach the database.
- Activity queries and deletions are scoped to the signed-in account on the server.
- API endpoints accept JSON and return JSON. Authentication does not redirect to a `returnTo`, `next`, or other user-provided URL.
- State-changing requests require the configured exact `APP_ORIGIN`; there is no permissive cross-origin API.
- Production cookies are marked `Secure`. Serve the production app over HTTPS.
