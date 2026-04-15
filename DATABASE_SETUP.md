# MySQL database setup

The app uses **MySQL only**. Prisma and the API read `DATABASE_URL` from a **`.env` file in the project root** (same folder as `package.json`).

---

## 1. Install and run MySQL

- Install MySQL (or MariaDB) and start the service.
- You need a **user** that can create databases (or use `root` locally).

---

## 2. Create your `.env` file

1. In the project root, copy the example file:
   - Copy `.env.example` to `.env`.
2. Open `.env` and set **`DATABASE_URL`** to your server.

**Template:**

```env
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DATABASE_NAME"
```

**Concrete example (local MySQL, default port, database `prs_db`):**

```env
DATABASE_URL="mysql://root:yourpassword@localhost:3306/prs_db"
```

**Notes:**

- Replace `USER`, `PASSWORD`, `HOST`, `PORT`, and `DATABASE_NAME` with your values.
- If your password has special characters (e.g. `@`, `#`, `%`), they must be **URL-encoded** in the connection string.
- The database name at the end (`prs_db` in the example) is the database the app will use. The API can create it on startup if it does not exist (`CREATE DATABASE IF NOT EXISTS`).

---

## 3. Apply the schema (pick **one** path)

### Path A — **New / empty** MySQL database

Use this when the database exists but has **no tables yet** (or you are fine using a fresh empty database).

1. Ensure `DATABASE_URL` in `.env` points at that database.
2. From the project root, run:

   ```bash
   npm run prisma:generate
   npm run db:migrate:deploy
   ```

3. Prisma will run the migration in `server/prisma/migrations/` and create all tables.

Then start the app:

```bash
npm run dev
```

---

### Path B — **Existing** database (tables already created)

Use this when you already have a `prs_db` (or other) database **with tables**, for example from a previous `db push` or manual setup, and Prisma reports that the database is “not empty” or you only need to **record** that the current schema matches the migration history.

1. Ensure `DATABASE_URL` in `.env` points at that database.
2. Run **once** (marks the baseline migration as applied **without** running SQL):

   ```bash
   npm run db:baseline
   ```

3. After that, for any **new** migrations you add later, run:

   ```bash
   npm run db:migrate:deploy
   ```

Then start the app:

```bash
npm run dev
```

---

## 4. Check that it worked

- Start the API: `npm run dev` (or `npm run dev:server`).
- Open `http://localhost:5175/api/health` (or the port in your terminal) — you should get `{ "ok": true }` (or use the app login if the client is running).

---

## 5. Commands reference

| Command | When to use |
|--------|----------------|
| `npm run prisma:generate` | After pulling schema changes; regenerates the Prisma client. |
| `npm run db:migrate:deploy` | Apply pending migrations (production or local). |
| `npm run db:baseline` | **One time** on an existing DB that already matches the schema (see Path B). |
| `npm run db:push` | Dev-only sync of `schema.prisma` to the DB without a migration file (use sparingly if you rely on migrations). |

---

## 6. Optional: CORS

If the Vite dev server uses a URL not allowed by default, set in `.env`:

```env
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

See comments in `.env.example`.
