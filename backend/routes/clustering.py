import os
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from models.db_models import Dataset, AnalysisRun, User
from models.schemas import ClusteringRequest, ClusteringResponse, ClusterStat
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.space_region_clustering import SpaceRegionClustering
from services.auth import get_current_user

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

@router.post("/clustering/run", response_model=ClusteringResponse)
async def run_clustering(
    request: ClusteringRequest,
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
        
        # Run DBSCAN Algorithm
        clustering = SpaceRegionClustering(epsilon=request.epsilon, min_samples=request.min_samples)
        total, clusters, noise, exec_time, assignments, summary = clustering.cluster_objects(points)
        
        # Log to Database
        db_run = AnalysisRun(
            dataset_id=dataset_db.id,
            algorithm="DBSCAN Clustering",
            execution_time=exec_time,
            cluster_count=clusters,
            noise_count=noise
        )
        db.add(db_run)
        db.commit()
        
        cluster_stats = [
            ClusterStat(cluster_id=s['cluster_id'], size=s['size'])
            for s in summary
        ]
        
        return ClusteringResponse(
            total_objects=total,
            cluster_count=clusters,
            noise_objects=noise,
            execution_time=exec_time,
            clusters=cluster_stats,
            assignments=assignments
        )
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
