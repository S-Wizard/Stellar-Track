import os
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.db_models import Dataset, AnalysisRun, User
from models.schemas import ConstellationRequest, ConstellationResponse, GroupStat, Edge
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.constellation_analyzer import ConstellationAnalyzer
from services.auth import get_current_user

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

@router.post("/constellation-analysis/run", response_model=ConstellationResponse)
async def run_constellation_analysis(
    request: ConstellationRequest,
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
        analyzer = ConstellationAnalyzer(connection_threshold=request.connection_threshold)
        result, exec_time = analyzer.analyze_network(points)
        
        # Log to Database
        db_run = AnalysisRun(
            dataset_id=dataset_db.id,
            algorithm="Constellation Analyzer",
            execution_time=exec_time,
            connection_threshold=request.connection_threshold,
            group_count=result["connected_groups"]
        )
        db.add(db_run)
        db.commit()
        
        groups_schema = [GroupStat(**g) for g in result["groups"]]
        edges_schema = [Edge(**e) for e in result["edges"]]
        
        return ConstellationResponse(
            total_objects=result["total_objects"],
            total_connections=result["total_connections"],
            connected_groups=result["connected_groups"],
            largest_group_size=result["largest_group_size"],
            isolated_objects=result["isolated_objects"],
            execution_time=exec_time,
            groups=groups_schema,
            group_assignments=result["group_assignments"],
            edges=edges_schema
        )
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
