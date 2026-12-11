# CampusPulse

CampusPulse is a campus information and issue management platform for students and college administrators. Students can report and track campus issues, find events and shared resources, and ask questions against campus documents. Administrators can review and manage reports and campus content from a separate portal.

## Features

- **Student access:** institutional email verification by one-time passcode (OTP), with an HttpOnly session cookie.
- **Issue reporting:** submit and track campus complaints, with automatic category, department, priority, and possible-duplicate analysis.
- **Administrator tools:** complaint queue and detail view, status updates and assignments, duplicate review, and complaint analytics.
- **Campus events:** browse and RSVP to events; administrators can publish and manage events and review attendees.
- **Student services:** marketplace listings and contact requests, lost-and-found reports, and shared study materials.
- **Campus assistant:** retrieve answers from the campus document collection and return source references. Generation uses Groq; retrieval uses ChromaDB and Sentence Transformers.
- **Responsive portals:** separate student and administrator experiences built for desktop and mobile screens.

## Technology

- **Frontend:** React, Vite, React Router, Tailwind CSS, Lucide, Recharts
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite
- **Campus assistant:** ChromaDB, Sentence Transformers, Groq
- **Complaint analysis:** Python classification, priority, and duplicate-detection services

## Repository layout

```text
backend/                  FastAPI application, SQLite setup, uploads, and environment example
  app/routes/             API routes for auth, complaints, events, and student services
  app/services/           Complaint, email, assistant, and reminder services
  seed.py                 Adds local sample users and complaints
frontend/                 React and Vite application
ml/complaint_intelligence/Complaint categorization, priority, and duplicate analysis
ml/rag/                   Document parsing, embeddings, and ChromaDB indexing
data/                     Campus documents used by the assistant
```

## Requirements

- Python 3.10 or newer
- Node.js and npm (use a current Node.js LTS release)
- SMTP credentials and an institutional email domain for student OTP sign-in
- A Groq API key to generate answers in the campus assistant

The assistant also downloads the `BAAI/bge-base-en-v1.5` embedding model the first time it is used or indexed. Model files are stored by the local model cache.

## Local development

### 1. Configure the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cp .env.example .env               # Windows: Copy-Item .env.example .env
```

Edit `backend/.env` and set the values for your environment:

- `CAMPUSPULSE_SECRET_KEY`: generate a unique secret, for example with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
- `CAMPUSPULSE_ADMIN_PASSWORD`: the local admin login password; use at least 12 characters.
- `CAMPUSPULSE_STUDENT_EMAIL_DOMAIN`: the domain students are allowed to verify with, such as `iiitl.ac.in`.
- `CAMPUSPULSE_SMTP_*`: working SMTP settings are required to deliver student verification codes.
- `GROQ_API_KEY`: required for generated assistant answers; the rest of the app can run without it.

Do not commit `.env` or real credentials. For local development, the example CORS origins and HTTP cookie setting are suitable. Production deployments must use HTTPS, a strong secret, secure cookies, and the exact frontend origin in `CAMPUSPULSE_CORS_ORIGINS`.

Create the local SQLite tables and sample data, including `admin@campuspulse.com`:

```bash
python seed.py
```

Run the API from the `backend/` directory so Uvicorn loads the configured environment file:

```bash
uvicorn app.main:app --reload --env-file .env
```

The API is available at `http://localhost:8000`. Interactive API documentation is at [`http://localhost:8000/docs`](http://localhost:8000/docs), and the health endpoint is [`http://localhost:8000/health`](http://localhost:8000/health).

### 2. Configure and run the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Vite serves the app at `http://localhost:5173`. The frontend defaults to the backend at `http://localhost:8000`. To use a different API address, create `frontend/.env.local` with:

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

### 3. Sign in

- Student portal: `http://localhost:5173/student/login`. Use an address at the configured institutional domain and a working SMTP server to receive the OTP.
- Admin portal: `http://localhost:5173/admin/login`. Use `admin@campuspulse.com` and the password configured as `CAMPUSPULSE_ADMIN_PASSWORD`.

`python seed.py` inserts sample complaint records for local development. It does not bypass OTP verification for student sign-in.

## Campus assistant documents

The assistant retrieves passages from files under `data/official/` and `data/reddit/`. Build or refresh the local ChromaDB index after changing those files:

```bash
cd ml/rag
python vector_store.py
```

The index is saved in `ml/rag/chroma_db/` and is ignored by Git. The assistant requires a non-empty index and a valid `GROQ_API_KEY` to generate answers. Official documents and student discussion sources are labeled separately in retrieved context.

## Frontend scripts

Run these commands from `frontend/`:

```bash
npm run dev       # Start Vite development server
npm run build     # Create a production build in frontend/dist/
npm run preview   # Preview the production build locally
npm run lint      # Run Oxlint
```

## Authentication and configuration notes

- Student verification codes expire after five minutes and are delivered by email; repeated login attempts are rate-limited.
- Sessions use an HttpOnly cookie and are revoked when the user signs out.
- The local database is `backend/campuspulse.db`. SQLite tables are created by the API at startup; `seed.py` adds development sample records.
- Uploaded files are stored under `backend/uploads/` and are not committed.
- Configuration examples are in [`backend/.env.example`](backend/.env.example). Keep real secrets in local environment files or your deployment secret manager.

## License

No license file is currently included. Contact the repository maintainers before reusing or redistributing this project.
