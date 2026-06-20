from fastapi import APIRouter, HTTPException, Depends
import os
from sqlalchemy.orm import Session
from services.dataset_generator import SpaceDatasetGenerator
from models.schemas import GenerateRequest, GenerateResponse, DatasetListResponse, DatasetMetadataListResponse, DatasetMetadata
from models.db_models import Dataset, User
from database import get_db
from services.auth import get_current_user

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

@router.post("/dataset/generate", response_model=GenerateResponse)
async def generate_dataset(
    request: GenerateRequest, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if request.size <= 0:
        raise HTTPException(status_code=400, detail="Size must be positive")
        
    try:
        gen = SpaceDatasetGenerator()
        df, elapsed_time = gen.generate_points(request.size)
        
        # Ensure unique filename
        base_filename = f"dataset_{request.size}"
        filename = f"{base_filename}.csv"
        filepath = os.path.join(DATA_DIR, filename)
        counter = 1
        while os.path.exists(filepath):
            filename = f"{base_filename}_{counter}.csv"
            filepath = os.path.join(DATA_DIR, filename)
            counter += 1

        gen.save_to_csv(df, filepath)
        
        # Save metadata to DB
        db_dataset = Dataset(
            dataset_name=f"Generated Dataset ({request.size})",
            filename=filename,
            record_count=request.size,
            generation_time=elapsed_time,
            created_by=current_user.id
        )
        db.add(db_dataset)
        db.commit()
        db.refresh(db_dataset)

        return GenerateResponse(
            success=True,
            filename=filename,
            count=request.size,
            generation_time=elapsed_time
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/dataset/list", response_model=DatasetListResponse)
async def list_datasets(db: Session = Depends(get_db)):
    # Query datasets from DB, order by creation time descending
    datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
    # Return filenames for compatibility with frontend, but frontend should ideally be updated to use DB IDs
    files = [d.filename for d in datasets]
    return DatasetListResponse(datasets=files)

@router.get("/dataset/metadata/list", response_model=DatasetMetadataListResponse)
async def list_datasets_metadata(db: Session = Depends(get_db)):
    datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
    metadata_list = [
        DatasetMetadata(
            id=d.id,
            dataset_name=d.dataset_name,
            filename=d.filename,
            record_count=d.record_count,
            generation_time=d.generation_time,
            created_at=d.created_at.isoformat() + "Z" if d.created_at else ""
        ) for d in datasets
    ]
    return DatasetMetadataListResponse(datasets=metadata_list)

@router.get("/dataset/load/{filename}")
async def load_dataset(filename: str):
    filepath = os.path.join(DATA_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    try:
        gen = SpaceDatasetGenerator()
        df = gen.load_from_csv(filepath)
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load dataset: {str(e)}")

@router.delete("/dataset/{filename}")
async def delete_dataset(
    filename: str, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dataset = db.query(Dataset).filter(Dataset.filename == filename).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset metadata not found")
    
    filepath = os.path.join(DATA_DIR, filename)
    
    try:
        if os.path.exists(filepath):
            os.remove(filepath)
            
        db.delete(dataset)
        db.commit()
        return {"success": True, "message": f"Deleted {filename}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete dataset: {str(e)}")
