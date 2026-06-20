from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import dataset, collision, auth, testing, boundary, dashboard, clustering, threat_ranking, constellation
from database import engine
from models.db_models import Base

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Space-Themed Spatial Data Analysis API",
    description="Backend for StellarTrack – Phases 1 & 2",
    version="2.0.0"
)

# Allow CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dataset.router, prefix="/api")
app.include_router(collision.router, prefix="/api")
app.include_router(boundary.router, prefix="/api")
app.include_router(clustering.router, prefix="/api")
app.include_router(threat_ranking.router, prefix="/api")
app.include_router(constellation.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(auth.router, prefix="/api/auth")
app.include_router(testing.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Welcome to StellarTrack Backend API"}
