
  # Purchase Request Management App

  This is a code bundle for Purchase Request Management App. The original project is available at https://www.figma.com/design/Hacp9rmBQhT0YJkmP459Mu/Purchase-Request-Management-App.

  ## Running the code

Run `npm i` to install the dependencies.

### Database (MySQL)
This project uses **MySQL (SQL)** via Prisma.

#### Option A: Run MySQL with Docker (recommended)
Start MySQL:

```bash
docker compose up -d
```

The default connection string (already in `.env`) is:

- `DATABASE_URL="mysql://prs_user:prs_pass@localhost:3306/prs_db"`

Sync the schema:

```bash
npm run db:push
```

### Start the app (frontend + API)
Run:

```bash
npm run dev
```

- Frontend: `http://localhost:5173/`
- API (dev default port): `http://localhost:5175/api/health`

### Production (BAC / office server)

1. **MySQL**: Create database and user; set `DATABASE_URL` in `.env`.
2. **Apply schema** (use migrations, not ad-hoc push):

   ```bash
   npm run db:migrate:deploy
   ```

3. **Environment variables** (minimum):

   | Variable | Purpose |
   |----------|---------|
   | `DATABASE_URL` | MySQL connection string |
   | `JWT_SECRET` | Random string, **≥ 32 characters** (e.g. `openssl rand -hex 32`) |
   | `PORT` | API port (default `5175`) |
   | `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API (e.g. `https://prs.yourgov.ph`) |
   | `ALLOW_SIGNUP` | `false` after the first admin account exists (`true` only temporarily for onboarding) |
   | `COOKIE_SECURE` | Set `true` when the app is served **only over HTTPS** |

4. **API process**: `npm run start` (skips `db push` in production; run migrations separately).

5. **Frontend**: `npm run build`, then serve the `dist/` folder from the same host as the UI (recommended: reverse proxy `/api` to the Node API so cookies stay same-site).

**Note:** Existing pilot users with old plaintext passwords can still log in once; the server upgrades their password to a bcrypt hash automatically.

## Mobile app (Android)
This project can be built as an **Android app** using Capacitor (same UI).

### Requirements
- Android Studio installed (with Android SDK)
- A physical Android phone (USB debugging enabled) or an emulator

### Build & open Android project
1) Build web assets:

```bash
npm run build:mobile
```

2) Sync assets into the Android project:

```bash
npm run cap:sync
```

3) Open Android Studio:

```bash
npm run cap:open:android
```

### Important: API URL on device
On mobile, there is no Vite proxy. Set `VITE_API_BASE_URL` to your PC's IP so the phone can reach the API. Add that app origin to the API's **`CORS_ORIGINS`** (comma-separated), or the browser/WebView will block requests.

Example `.env` (replace `192.168.1.10` with your computer's LAN IP):

```env
VITE_API_BASE_URL="http://192.168.1.10:5175"
```

The app stores a short-lived API token in `sessionStorage` when using a separate API base URL (cookies are often blocked cross-origin).

Then re-run:

```bash
npm run build:mobile
npm run cap:sync
```
  