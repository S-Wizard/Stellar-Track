import time
import math
from typing import List, Tuple, Dict
from collections import defaultdict

class SpaceRegionClustering:
    def __init__(self, epsilon: float = 15.0, min_samples: int = 4):
        self.epsilon = epsilon
        self.min_samples = min_samples

    def cluster_objects(self, points: List[dict]) -> Tuple[int, int, int, float, List[int], List[dict]]:
        """
        Runs a grid-optimized DBSCAN algorithm on celestial objects.
        Returns:
            total_objects
            cluster_count
            noise_objects
            execution_time
            assignments (list of cluster IDs, -1 for noise)
            clusters_summary (list of dicts with cluster_id and size, sorted by size descending)
        """
        start_time = time.time()
        
        n = len(points)
        
        # Grid for O(N) neighborhood lookup
        # Cell size should be epsilon
        cell_size = self.epsilon
        grid = defaultdict(list)
        
        for i, p in enumerate(points):
            cell_x = int(math.floor(p['x'] / cell_size))
            cell_y = int(math.floor(p['y'] / cell_size))
            grid[(cell_x, cell_y)].append(i)
            
        def get_neighbors(idx: int) -> List[int]:
            px, py = points[idx]['x'], points[idx]['y']
            cell_x = int(math.floor(px / cell_size))
            cell_y = int(math.floor(py / cell_size))
            
            neighbors = []
            # Check 3x3 cells around the point's cell
            for dx in [-1, 0, 1]:
                for dy in [-1, 0, 1]:
                    neighbor_cell = (cell_x + dx, cell_y + dy)
                    if neighbor_cell in grid:
                        for neighbor_idx in grid[neighbor_cell]:
                            nx, ny = points[neighbor_idx]['x'], points[neighbor_idx]['y']
                            dist_sq = (px - nx)**2 + (py - ny)**2
                            if dist_sq <= self.epsilon**2:
                                neighbors.append(neighbor_idx)
            return neighbors

        # DBSCAN Implementation
        # States: 0 = unvisited, 1 = visited
        visited = [False] * n
        # Assignments: -1 = noise, 0, 1, 2... = cluster IDs
        assignments = [-1] * n
        cluster_id = 0
        
        for i in range(n):
            if visited[i]:
                continue
                
            visited[i] = True
            neighbors = get_neighbors(i)
            
            if len(neighbors) < self.min_samples:
                # Noise (already -1 by default)
                continue
                
            # Expand cluster
            cluster_id += 1
            current_cluster = cluster_id
            
            assignments[i] = current_cluster
            
            # Neighbors queue
            seed_set = list(neighbors)
            # Remove self to avoid infinite loops if it happens
            if i in seed_set:
                seed_set.remove(i)
                
            queue_idx = 0
            while queue_idx < len(seed_set):
                current_p = seed_set[queue_idx]
                queue_idx += 1
                
                if not visited[current_p]:
                    visited[current_p] = True
                    current_neighbors = get_neighbors(current_p)
                    if len(current_neighbors) >= self.min_samples:
                        # Add new neighbors to seed_set
                        seed_set.extend(current_neighbors)
                        
                # If not assigned to any cluster, assign it
                if assignments[current_p] == -1:
                    assignments[current_p] = current_cluster

        execution_time = time.time() - start_time
        
        # Calculate statistics
        cluster_sizes = defaultdict(int)
        noise_count = 0
        
        for a in assignments:
            if a == -1:
                noise_count += 1
            else:
                cluster_sizes[a] += 1
                
        clusters_summary = [
            {"cluster_id": k, "size": v}
            for k, v in cluster_sizes.items()
        ]
        
        # Sort by size descending
        clusters_summary.sort(key=lambda x: x['size'], reverse=True)
        
        total_clusters = len(clusters_summary)
        
        return (
            n, 
            total_clusters, 
            noise_count, 
            execution_time, 
            assignments, 
            clusters_summary
        )
