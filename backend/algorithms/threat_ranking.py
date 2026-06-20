import time
import math
import heapq
from typing import List, Tuple, Dict
from collections import defaultdict

class ThreatRankingEngine:
    def __init__(self, distance_weight: float = 0.5, density_weight: float = 0.3, type_weight: float = 0.2):
        self.distance_weight = distance_weight
        self.density_weight = density_weight
        self.type_weight = type_weight
        
        # Local density radius
        self.density_radius = 20.0
        
        self.type_risk = {
            "Space Debris": 100,
            "Asteroid": 75,
            "Satellite": 50,
            "Star": 25
        }

    def get_threat_level(self, score: int) -> str:
        if score >= 90: return "Critical"
        if score >= 70: return "High"
        if score >= 40: return "Medium"
        return "Low"

    def rank_objects(self, points: List[dict]) -> Tuple[List[dict], float, dict]:
        start_time = time.time()
        n = len(points)
        
        if n == 0:
            return [], 0.0, {}

        # 1. Build Spatial Grid for O(n) proximity search
        cell_size = self.density_radius
        grid = defaultdict(list)
        
        for i, p in enumerate(points):
            cx = int(math.floor(p['x'] / cell_size))
            cy = int(math.floor(p['y'] / cell_size))
            grid[(cx, cy)].append(i)
            
        def get_neighborhood(idx: int) -> Tuple[float, int]:
            px, py = points[idx]['x'], points[idx]['y']
            cx = int(math.floor(px / cell_size))
            cy = int(math.floor(py / cell_size))
            
            min_dist_sq = float('inf')
            density_count = 0
            
            for dx in [-1, 0, 1]:
                for dy in [-1, 0, 1]:
                    neighbor_cell = (cx + dx, cy + dy)
                    if neighbor_cell in grid:
                        for n_idx in grid[neighbor_cell]:
                            if n_idx == idx: continue
                            nx, ny = points[n_idx]['x'], points[n_idx]['y']
                            dist_sq = (px - nx)**2 + (py - ny)**2
                            if dist_sq < min_dist_sq:
                                min_dist_sq = dist_sq
                            if dist_sq <= self.density_radius**2:
                                density_count += 1
                                
            # If no neighbor found in immediate 3x3 cells, find globally (fallback)
            if min_dist_sq == float('inf'):
                for n_idx, p_n in enumerate(points):
                    if n_idx == idx: continue
                    dist_sq = (px - p_n['x'])**2 + (py - p_n['y'])**2
                    if dist_sq < min_dist_sq:
                        min_dist_sq = dist_sq
                        
            return math.sqrt(min_dist_sq) if min_dist_sq != float('inf') else float('inf'), density_count

        # 2. Calculate scores
        max_density = 1
        objects_with_metrics = []
        
        for i in range(n):
            dist, dens = get_neighborhood(i)
            objects_with_metrics.append((i, dist, dens))
            if dens > max_density:
                max_density = dens
                
        # To avoid division by zero and normalize distance
        # Let's say max critical distance is 100. distance_score = max(0, 100 - dist)
        # We will map distance to a 0-100 score.
        max_critical_dist = 100.0
        
        scored_objects = []
        max_heap = []
        
        stats = {
            "critical_count": 0,
            "high_count": 0,
            "medium_count": 0,
            "low_count": 0,
            "highest_score": 0,
            "avg_score": 0,
            "total_score": 0
        }

        for i, dist, dens in objects_with_metrics:
            p = points[i]
            
            # Distance Risk: Closer = higher risk
            dist_score = max(0, min(100, (1.0 - (dist / max_critical_dist)) * 100))
            if dist == float('inf'): dist_score = 0
            
            # Density Risk: More objects = higher risk
            dens_score = (dens / max_density) * 100
            
            # Type Risk
            type_score = self.type_risk.get(p.get('type', 'Star'), 25)
            
            # Weighted Total
            total_score = int(
                (dist_score * self.distance_weight) + 
                (dens_score * self.density_weight) + 
                (type_score * self.type_weight)
            )
            
            total_score = min(100, max(0, total_score))
            level = self.get_threat_level(total_score)
            
            # Update stats
            if level == "Critical": stats["critical_count"] += 1
            elif level == "High": stats["high_count"] += 1
            elif level == "Medium": stats["medium_count"] += 1
            else: stats["low_count"] += 1
            
            if total_score > stats["highest_score"]:
                stats["highest_score"] = total_score
            stats["total_score"] += total_score
            
            # Python heapq is min-heap, so we push negative score
            # We also push object index to break ties
            heapq.heappush(max_heap, (-total_score, i, dist, level))
            
        stats["avg_score"] = int(stats["total_score"] / n) if n > 0 else 0

        # Extract all from heap
        ranked_results = []
        while max_heap:
            neg_score, i, dist, level = heapq.heappop(max_heap)
            p = points[i]
            ranked_results.append({
                "id": p.get('id', i),
                "name": p.get('name', f"OBJ-{i}"),
                "type": p.get('type', "Unknown"),
                "x": p.get('x', 0),
                "y": p.get('y', 0),
                "threat_score": -neg_score,
                "threat_level": level,
                "nearest_distance": round(dist, 2),
                "cluster_id": -1 # cluster ID will be injected later if clustering is available, or left -1
            })
            
        execution_time = time.time() - start_time
        return ranked_results, execution_time, stats
