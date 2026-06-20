import os
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.db_models import Dataset, AnalysisRun, User
from models.schemas import ThreatRankingRequest, ThreatRankingResponse, ThreatObject
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.threat_ranking import ThreatRankingEngine
from services.auth import get_current_user

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

@router.post("/threat-ranking/run", response_model=ThreatRankingResponse)
async def run_threat_ranking(
    request: ThreatRankingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dataset_db = db.query(Dataset).filter(Dataset.filename == request.dataset).first()
    if not dataset_db:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    filepath = os.path.join(DATA_DIR, request.dataset)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Dataset file not found on disk")
        
    try:
        # Load data
        gen = SpaceDatasetGenerator()
        df = gen.load_from_csv(filepath)
        points = df.to_dict(orient="records")
        
        # Run Algorithm
        engine = ThreatRankingEngine(
            distance_weight=request.distance_weight,
            density_weight=request.density_weight,
            type_weight=request.type_weight
        )
        ranked_results, exec_time, stats = engine.rank_objects(points)
        
        top_threat_name = ranked_results[0]['name'] if ranked_results else "None"
        threat_count = stats["critical_count"] + stats["high_count"] + stats["medium_count"]
        
        # Log to Database
        db_run = AnalysisRun(
            dataset_id=dataset_db.id,
            algorithm="Threat Ranking System",
            execution_time=exec_time,
            top_threat=top_threat_name,
            threat_count=threat_count
        )
        db.add(db_run)
        db.commit()
        
        threats_schema = [ThreatObject(**t) for t in ranked_results]
        
        return ThreatRankingResponse(
            total_objects=len(points),
            execution_time=exec_time,
            critical_count=stats["critical_count"],
            high_count=stats["high_count"],
            medium_count=stats["medium_count"],
            low_count=stats["low_count"],
            highest_score=stats["highest_score"],
            avg_score=stats["avg_score"],
            threats=threats_schema
        )
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
