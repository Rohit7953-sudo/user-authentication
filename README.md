# User Authentication System

A React + Express authentication app designed for a Vercel frontend, Render API, and MongoDB Atlas database.

## Features

- Register and log in with an email address and password.
- Hash passwords with bcrypt before storing them.
- Sign a one-day JWT after registration or login and store it in an HTTP-only cookie.
- Protect the current-user endpoint with JWT middleware.
- Log out by clearing the authentication cookie.
- Return the signed-in user's name, email, role, and account creation date to the dashboard.
- Restrict cross-origin requests to configured frontend origins.
- Provide an admin-only user directory with search, pagination, and role management.

New accounts receive the `user` role. The API protects admin endpoints with role-based authorization; roles should only be changed by trusted server-side administration.

To provision the first administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment and run `npm run admin:provision` from the `server` directory. The password must be at least 12 characters and is stored as a bcrypt hash. If that email already belongs to a non-admin account, the command promotes it and sets the configured password; an account already marked as admin is left unchanged. Never commit real credentials or put them in the frontend. An admin signs in through the regular app login page, then opens **Open admin panel** from the account dashboard. There is no public admin signup or role-escalation endpoint. Admins can search users and change roles; the API prevents removing the last admin or an admin's own access.

## Run locally

Requirements: Node.js 20+ and a MongoDB database (local or Atlas).

1. Install API dependencies:

   ```sh
   cd server
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN`. Use a long, random `JWT_SECRET` (for example, generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).

3. Start the API:

   ```sh
   npm run dev
   ```

4. In another terminal, install and start the frontend:

   ```sh
   cd client
   npm install
   ```

   Copy `client/.env.example` to `client/.env`, leave `VITE_API_URL` as `http://localhost:5000`, then run:

   ```sh
   npm run dev
   ```

   Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Deploy

### 1. MongoDB Atlas

- Create an Atlas cluster and database user.
- Add the Render service's outbound IPs to Atlas Network Access. If your Render plan does not provide fixed outbound IPs, Atlas may need `0.0.0.0/0`; use a strong database password and least-privilege database user.
- Copy the cluster connection string. Replace the password placeholder and include the database name, for example `mongodb+srv://.../user_auth?retryWrites=true&w=majority`.

### 2. API on Render

- Create a **Web Service** from this repository and set its **Root Directory** to `server`.
- Build command: `npm install`
- Start command: `npm start`
- Set these environment variables:
  - `MONGODB_URI`: Atlas connection string
  - `JWT_SECRET`: a unique, high-entropy secret
  - `CLIENT_ORIGIN`: the deployed Vercel origin, e.g. `https://your-app.vercel.app` (comma-separated origins are supported)
  - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: administrator account credentials, stored as Render environment secrets
  - `NODE_ENV`: `production`
- After deploying the API, run `npm run admin:provision` once from the Render Shell to create or promote the administrator account. Do not set these credentials as `VITE_*` variables or commit them to the repository.
- Wait for the service to become healthy at `/api/health`.

### 3. Frontend on Vercel

- Import the repository as a Vercel project.
- Set the **Root Directory** to `client`.
- Add `VITE_API_URL` with the Render service origin, e.g. `https://your-api.onrender.com` (no trailing slash).
- Deploy, then update Render's `CLIENT_ORIGIN` to the exact deployed Vercel origin and redeploy/restart the API.
- If you use Vercel preview deployments, add the specific preview origin(s) to `CLIENT_ORIGIN` as well. Avoid wildcard origins with credentialed cookies.

The production cookie is `Secure`, `HttpOnly`, and `SameSite=None` so the Vercel site can make credentialed requests to the separately hosted Render API. The browser must allow cross-site cookies for this deployment arrangement.

## API

- `GET /` — API status and health-check path.
- `POST /api/auth/register` — `{ "name", "email", "password" }`; creates an account and signs in.
- `POST /api/auth/login` — `{ "email", "password" }`; signs in.
- `POST /api/auth/logout` — clears the auth cookie.
- `GET /api/auth/me` — requires a valid auth cookie; returns the current user's profile.
- `GET /api/health` — health check.
- `GET /api/admin/users?q=&page=` — admin-only user search and pagination.
- `PATCH /api/admin/users/:userId/role` — admin-only role change; body is `{ "role": "user" | "admin" }`.

Passwords must be at least 8 characters. The API normalizes email addresses and does not return password hashes.
