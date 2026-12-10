import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.database import init_db
from app.routes import complaints
from app.routes import admin
from app.routes import chat
from app.routes import auth
from app.routes import events
from app.routes import marketplace
from app.routes import lost_found
from app.routes import study_materials
from app.services.event_reminders import event_reminder_loop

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
app.include_router(events.student_router)
app.include_router(events.admin_router)
app.include_router(marketplace.router)
app.include_router(marketplace.admin_router)
app.include_router(lost_found.router)
app.include_router(lost_found.admin_router)
app.include_router(study_materials.router)
app.include_router(study_materials.admin_router)

_event_reminder_task = None


@app.on_event("startup")
def startup():
    global _event_reminder_task
    init_db()
    _event_reminder_task = asyncio.get_running_loop().create_task(event_reminder_loop())


@app.on_event("shutdown")
async def shutdown():
    if _event_reminder_task:
        _event_reminder_task.cancel()
        try:
            await _event_reminder_task
        except asyncio.CancelledError:
            pass


@app.get("/")
def root():
    return {"message": "Welcome to CampusPulse API", "status": "running"}


@app.get("/health")
def health():
    return {"status": "healthy"}
