import pandas as pd
import numpy as np
import time
import os
from typing import Tuple, Dict, Any

class SpaceDatasetGenerator:
    """
    Generator for simulating celestial objects in a 2D space.
    """
    TYPES = ["Satellite", "Space Debris", "Asteroid", "Star"]
    
    def __init__(self, x_range: Tuple[float, float] = (0.0, 1000.0), y_range: Tuple[float, float] = (0.0, 1000.0)):
        self.x_range = x_range
        self.y_range = y_range
        
    def generate_points(self, n: int) -> Tuple[pd.DataFrame, float]:
        start_time = time.time()
        
        # Generate realistic names
        prefixes = {
            "Satellite": ["SAT", "ORB", "COM", "TEL"],
            "Space Debris": ["DEB", "JNK", "PCE", "FRG"],
            "Asteroid": ["AST", "NEO", "ROC", "MET"],
            "Star": ["STR", "SUN", "PUL", "QSR"]
        }
        
        types = np.random.choice(self.TYPES, size=n)
        names = [f"{np.random.choice(prefixes[t])}-{i:04d}" for i, t in enumerate(types, 1)]
        
        data = {
            "id": np.arange(1, n + 1),
            "name": names,
            "type": types,
            "x": np.round(np.random.uniform(self.x_range[0], self.x_range[1], size=n), 2),
            "y": np.round(np.random.uniform(self.y_range[0], self.y_range[1], size=n), 2)
        }
        
        df = pd.DataFrame(data)
        elapsed_time = time.time() - start_time
        
        return df, elapsed_time
        
    def save_to_csv(self, data: pd.DataFrame, filename: str) -> str:
        if data.empty:
            raise ValueError("Dataset is empty. Call generate_points() first.")
            
        os.makedirs(os.path.dirname(os.path.abspath(filename)), exist_ok=True)
        data.to_csv(filename, index=False)
        return filename
        
    def load_from_csv(self, filename: str) -> pd.DataFrame:
        if not os.path.exists(filename):
            raise FileNotFoundError(f"Dataset file {filename} not found.")
        return pd.read_csv(filename)
