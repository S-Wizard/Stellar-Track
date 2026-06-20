import pandas as pd
import numpy as np
import time
import os
from typing import Tuple

class SpaceDatasetGenerator:
    """
    Generator for simulating celestial objects in a 2D space.
    """
    TYPES = ["Satellite", "Space Debris", "Asteroid", "Star"]
    
    def __init__(self, x_range: Tuple[float, float] = (0.0, 1000.0), y_range: Tuple[float, float] = (0.0, 1000.0)):
        self.x_range = x_range
        self.y_range = y_range
        self.dataset = pd.DataFrame()
        
    def generate_points(self, n: int) -> Tuple[pd.DataFrame, float]:
        start_time = time.time()
        data = {
            "id": np.arange(1, n + 1),
            "name": [f"OBJ-{i:06d}" for i in range(1, n + 1)],
            "type": np.random.choice(self.TYPES, size=n),
            "x": np.round(np.random.uniform(self.x_range[0], self.x_range[1], size=n), 2),
            "y": np.round(np.random.uniform(self.y_range[0], self.y_range[1], size=n), 2)
        }
        self.dataset = pd.DataFrame(data)
        elapsed_time = time.time() - start_time
        return self.dataset, elapsed_time
        
    def save_to_csv(self, filename: str) -> str:
        if self.dataset.empty:
            raise ValueError("Dataset is empty. Call generate_points() first.")
        os.makedirs(os.path.dirname(os.path.abspath(filename)), exist_ok=True)
        self.dataset.to_csv(filename, index=False)
        return filename
        
    def load_from_csv(self, filename: str) -> pd.DataFrame:
        self.dataset = pd.read_csv(filename)
        return self.dataset
