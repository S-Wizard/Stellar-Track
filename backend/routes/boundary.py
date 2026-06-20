from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
import os
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.convex_hull import ConvexHullGenerator
from models.schemas import BoundaryAnalysisRequest
from database import get_db
from models.db_models import Dataset, AnalysisRun

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


@router.post("/boundary-analysis/run")
async def run_boundary_analysis(request: BoundaryAnalysisRequest, db: Session = Depends(get_db)):
    """
    Run the Graham Scan Convex Hull algorithm on a saved dataset.
    """
    filepath = os.path.join(DATA_DIR, request.dataset)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail=f"Dataset '{request.dataset}' not found.")

    dataset_record = db.query(Dataset).filter(Dataset.filename == request.dataset).first()
    
    try:
        gen = SpaceDatasetGenerator()
        df = gen.load_from_csv(filepath)
        points = df.to_dict(orient="records")

        algo = ConvexHullGenerator()
        result = algo.generate_hull(points)

        if dataset_record:
            analysis_run = AnalysisRun(
                dataset_id=dataset_record.id,
                algorithm=result["algorithm"],
                execution_time=result["execution_time"],
                boundary_point_count=result["boundary_points"]
            )
            db.add(analysis_run)
            db.commit()

        return result

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
