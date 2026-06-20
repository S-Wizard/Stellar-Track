from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
import os
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.closest_pair import ClosestPairDetector
from models.schemas import CollisionAnalysisRequest
from database import get_db
from models.db_models import Dataset, AnalysisRun

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


@router.post("/collision-analysis/run")
async def run_collision_analysis(request: CollisionAnalysisRequest, db: Session = Depends(get_db)):
    """
    Run the Divide & Conquer Closest Pair algorithm on a saved dataset.
    """
    filepath = os.path.join(DATA_DIR, request.dataset)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail=f"Dataset '{request.dataset}' not found.")

    dataset_record = db.query(Dataset).filter(Dataset.filename == request.dataset).first()
    
    try:
        gen = SpaceDatasetGenerator()
        df = gen.load_from_csv(filepath)
        points = df.to_dict(orient="records")

        algo = ClosestPairDetector()
        result = algo.find_closest_pair(points)

        if dataset_record:
            analysis_run = AnalysisRun(
                dataset_id=dataset_record.id,
                algorithm=result["algorithm"],
                execution_time=result["execution_time"],
                distance_found=result["distance"],
                risk_level=result["risk_level"]
            )
            db.add(analysis_run)
            db.commit()

        return result

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
