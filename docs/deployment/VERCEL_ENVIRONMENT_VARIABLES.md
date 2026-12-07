# Vercel Environment Variables — FSD-SDG-4

Configure these variables in **Vercel → Project → Settings → Environment Variables** for **Production** and **Preview** environments. Never commit real secret values to Git.

---

## 1. Required Database & Runtime Variables

| Variable       | Required    | Scope               | Description                                                                                                          |
| :------------- | :---------- | :------------------ | :------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | **Yes**     | Production, Preview | Pooled PostgreSQL connection string (e.g., Neon/Supabase/Prisma Postgres pooler URL with `?sslmode=require`).        |
| `DIRECT_URL`   | Conditional | Production, Preview | Direct non-pooled PostgreSQL URL if required by your database provider for `prisma migrate deploy`.                  |
| `NODE_ENV`     | **Yes**     | Production          | Set to `production` (Vercel sets this automatically for production deployments).                                     |
| `APP_BASE_URL` | **Yes**     | Production, Preview | Canonical deployed URL (e.g., `https://your-project.vercel.app`) used in invitation links and password-reset emails. |
| `CORS_ORIGIN`  | **Yes**     | Production, Preview | Allowed origin(s), e.g., `https://your-project.vercel.app,https://*.vercel.app`.                                     |

## 2. Authentication & Security

| Variable         | Required               | Scope               | Description                                                                                    |
| :--------------- | :--------------------- | :------------------ | :--------------------------------------------------------------------------------------------- |
| `SESSION_SECRET` | Optional / Recommended | Production, Preview | High-entropy secret (32+ chars) if session signing is enabled; never reuse development values. |
| `LOG_LEVEL`      | Recommended            | Production          | `info` (or `warn`) for structured Pino logs without PII.                                       |

## 3. Email Delivery (Gmail SMTP / Nodemailer)

| Variable            | Required            | Scope               | Description                                     |
| :------------------ | :------------------ | :------------------ | :---------------------------------------------- |
| `MAIL_HOST`         | **Yes** (for email) | Production, Preview | `smtp.gmail.com`                                |
| `MAIL_PORT`         | **Yes** (for email) | Production, Preview | `465`                                           |
| `MAIL_SECURE`       | **Yes** (for email) | Production, Preview | `true`                                          |
| `MAIL_USER`         | **Yes** (for email) | Production, Preview | Sender Gmail address.                           |
| `MAIL_APP_PASSWORD` | **Yes** (for email) | Production, Preview | 16-character Gmail App Password (never commit). |
| `MAIL_FROM_NAME`    | Optional            | Production, Preview | `EDVARQ`                                        |

## 4. Edvarq AI Assistant (Groq)

| Variable        | Required         | Scope               | Description                                                      |
| :-------------- | :--------------- | :------------------ | :--------------------------------------------------------------- |
| `AI_ENABLED`    | **Yes** (for AI) | Production, Preview | `true` to enable the AI assistant, `false` to disable.           |
| `AI_PROVIDER`   | **Yes** (for AI) | Production, Preview | `groq`                                                           |
| `GROQ_API_KEY`  | **Yes** (for AI) | Production, Preview | Groq API key (read server-side only; never exposed to `VITE_*`). |
| `GROQ_BASE_URL` | Optional         | Production, Preview | `https://api.groq.com/openai/v1`                                 |
| `AI_MODEL`      | Optional         | Production, Preview | e.g., `llama-3.3-70b-versatile` (or your configured Groq model). |

## 5. Frontend Build Variables

| Variable            | Required | Scope               | Description                                                                      |
| :------------------ | :------- | :------------------ | :------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Optional | Production, Preview | Leave **unset** or empty (`""`) for single-domain `/api/v1/*` routing on Vercel. |
