# CampusPulse backend configuration

Copy `.env.example` to `.env`, replace every placeholder with values for your environment, and use a unique random `CAMPUSPULSE_SECRET_KEY`. The backend loads this file on startup. Do not commit `.env`.

Student OTP sign-in requires `CAMPUSPULSE_STUDENT_EMAIL_DOMAIN` and working SMTP settings. Codes are emailed, expire after five minutes, and are never returned by the API. Admin sign-in requires `CAMPUSPULSE_ADMIN_PASSWORD`; there is no default password. Seed the local database with `python seed.py` to create the `admin@campuspulse.com` account.

Authentication uses an HttpOnly session cookie. Local development uses `CAMPUSPULSE_COOKIE_SECURE=false` because Vite runs over HTTP. Set `CAMPUSPULSE_ENV=production`, use HTTPS, and configure exact production frontend origins in `CAMPUSPULSE_CORS_ORIGINS` for deployment. Production requires `CAMPUSPULSE_SECRET_KEY`; sessions are revoked on logout and expire after the configured TTL.

Login attempt counters, OTP challenges, and active sessions are stored in SQLite. The existing `create_all` startup creates their tables for a fresh database; existing databases get the new tables on next startup.
