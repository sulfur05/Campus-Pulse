from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.database import init_db
from app.routes import complaints
from app.routes import admin
from app.routes import chat
from app.routes import auth

app = FastAPI(
    title="CampusPulse API",
    description="AI-powered Campus Information and Issue Intelligence Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv(
        "CAMPUSPULSE_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(complaints.router)
app.include_router(admin.router)
app.include_router(chat.router)
app.include_router(auth.router)


@app.on_event("startup")
def startup():
    init_db()


@app.get("/")
def root():
    return {"message": "Welcome to CampusPulse API", "status": "running"}


@app.get("/health")
def health():
    return {"status": "healthy"}
