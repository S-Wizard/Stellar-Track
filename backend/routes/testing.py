from fastapi import APIRouter
import os
import pandas as pd
from services.dataset_generator import SpaceDatasetGenerator
from algorithms.closest_pair import ClosestPairDetector

router = APIRouter()
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

@router.get("/test/dataset-generator")
async def test_dataset_generator():
    try:
        gen = SpaceDatasetGenerator()
        df, _ = gen.generate_points(100)
        if len(df) == 100 and all(col in df.columns for col in ['id', 'name', 'type', 'x', 'y']):
            return {"status": "PASS", "result": "Generated 100 objects with correct columns"}
        else:
            return {"status": "FAIL", "result": "Incorrect length or columns"}
    except Exception as e:
        return {"status": "FAIL", "result": str(e)}

@router.get("/test/csv-export")
async def test_csv_export():
    filepath = os.path.join(DATA_DIR, "test_export.csv")
    try:
        gen = SpaceDatasetGenerator()
        df, _ = gen.generate_points(50)
        gen.save_to_csv(df, filepath)
        
        if os.path.exists(filepath):
            os.remove(filepath)
            return {"status": "PASS", "result": "CSV exported successfully"}
        else:
            return {"status": "FAIL", "result": "File was not created"}
    except Exception as e:
        if os.path.exists(filepath):
            os.remove(filepath)
        return {"status": "FAIL", "result": str(e)}

@router.get("/test/csv-import")
async def test_csv_import():
    filepath = os.path.join(DATA_DIR, "test_import.csv")
    try:
        gen = SpaceDatasetGenerator()
        df, _ = gen.generate_points(50)
        gen.save_to_csv(df, filepath)
        
        loaded_df = gen.load_from_csv(filepath)
        os.remove(filepath)
        
        if len(loaded_df) == 50 and all(col in loaded_df.columns for col in ['id', 'name', 'type', 'x', 'y']):
            return {"status": "PASS", "result": "CSV imported successfully and matches structure"}
        else:
            return {"status": "FAIL", "result": "Imported data is incorrect"}
    except Exception as e:
        if os.path.exists(filepath):
            os.remove(filepath)
        return {"status": "FAIL", "result": str(e)}

@router.get("/test/collision-analysis")
async def test_collision_analysis():
    try:
        gen = SpaceDatasetGenerator()
        df, _ = gen.generate_points(100)
        points = df.to_dict(orient="records")
        
        algo = ClosestPairDetector()
        result = algo.find_closest_pair(points)
        
        if result["success"] and "distance" in result and "risk_level" in result:
            return {"status": "PASS", "result": "Closest pair found successfully"}
        else:
            return {"status": "FAIL", "result": "Invalid algorithm output"}
    except Exception as e:
        return {"status": "FAIL", "result": str(e)}

@router.get("/test/all")
async def test_all():
    report = [
        {"feature": "Dataset Generator", **await test_dataset_generator()},
        {"feature": "CSV Export", **await test_csv_export()},
        {"feature": "CSV Import", **await test_csv_import()},
        {"feature": "Collision Analysis", **await test_collision_analysis()}
    ]
    return report
