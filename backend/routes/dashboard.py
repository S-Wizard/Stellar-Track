from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models.db_models import Dataset, AnalysisRun, User
from models.schemas import DashboardStatsResponse, DatasetMetadata, AnalysisRunMetadata
from services.auth import get_current_user

router = APIRouter()

@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Aggregations
    total_datasets = db.query(Dataset).count()
    total_objects = db.query(func.sum(Dataset.record_count)).scalar() or 0
    total_analyses = db.query(AnalysisRun).count()
    
    # Latest Analysis Status
    latest_analysis = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).first()
    latest_status = "Awaiting Data"
    latest_analysis_time = None
    if latest_analysis:
        latest_status = "System Nominal"
        latest_analysis_time = latest_analysis.created_at.isoformat() + "Z" if latest_analysis.created_at else None
    
    # Recent Datasets (Top 5)
    recent_datasets_db = db.query(Dataset).order_by(Dataset.created_at.desc()).limit(5).all()
    recent_datasets = [
        DatasetMetadata(
            id=d.id,
            dataset_name=d.dataset_name,
            filename=d.filename,
            record_count=d.record_count,
            generation_time=d.generation_time,
            created_at=d.created_at.isoformat() + "Z" if d.created_at else ""
        ) for d in recent_datasets_db
    ]
    
    # Recent Analyses (Top 5)
    recent_analyses_db = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).limit(5).all()
    recent_analyses = []
    for a in recent_analyses_db:
        dataset_name = a.dataset.dataset_name if a.dataset else "Deleted Dataset"
        recent_analyses.append(
            AnalysisRunMetadata(
                id=a.id,
                algorithm=a.algorithm,
                dataset_name=dataset_name,
                execution_time=a.execution_time,
                risk_level=a.risk_level,
                created_at=a.created_at.isoformat() + "Z" if a.created_at else ""
            )
        )
    
    return DashboardStatsResponse(
        total_datasets=total_datasets,
        total_objects=int(total_objects),
        total_analyses=total_analyses,
        latest_analysis_status=latest_status,
        latest_analysis_time=latest_analysis_time,
        recent_datasets=recent_datasets,
        recent_analyses=recent_analyses
    )
