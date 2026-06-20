import time
import math
from typing import List, Tuple, Dict
from collections import defaultdict, deque

class ConstellationAnalyzer:
    def __init__(self, connection_threshold: float = 30.0):
        self.connection_threshold = connection_threshold
        
    def analyze_network(self, points: List[dict]) -> Tuple[dict, float]:
        start_time = time.time()
        n = len(points)
        
        if n == 0:
            return {
                "total_objects": 0,
                "total_connections": 0,
                "connected_groups": 0,
                "largest_group_size": 0,
                "isolated_objects": 0,
                "groups": [],
                "group_assignments": [],
                "edges": []
            }, 0.0

        # 1. Build Graph using Spatial Grid (O(n) average)
        cell_size = self.connection_threshold
        grid = defaultdict(list)
        
        for i, p in enumerate(points):
            cx = int(math.floor(p['x'] / cell_size))
            cy = int(math.floor(p['y'] / cell_size))
            grid[(cx, cy)].append(i)
            
        adj_list = defaultdict(list)
        edges = []
        total_connections = 0
        threshold_sq = self.connection_threshold ** 2
        
        # Build adjacency list
        for i, p in enumerate(points):
            px, py = p['x'], p['y']
            cx = int(math.floor(px / cell_size))
            cy = int(math.floor(py / cell_size))
            
            for dx in [-1, 0, 1]:
                for dy in [-1, 0, 1]:
                    neighbor_cell = (cx + dx, cy + dy)
                    if neighbor_cell in grid:
                        for n_idx in grid[neighbor_cell]:
                            # Only add edges where i < n_idx to avoid duplicates
                            if i < n_idx:
                                nx, ny = points[n_idx]['x'], points[n_idx]['y']
                                dist_sq = (px - nx)**2 + (py - ny)**2
                                if dist_sq <= threshold_sq:
                                    adj_list[i].append(n_idx)
                                    adj_list[n_idx].append(i)
                                    edges.append({"source": i, "target": n_idx})
                                    total_connections += 1

        # 2. Find Connected Components using BFS
        visited = [False] * n
        group_assignments = [-1] * n
        groups = []
        current_group_id = 1
        
        for i in range(n):
            if not visited[i]:
                # If isolated node
                if not adj_list[i]:
                    visited[i] = True
                    group_assignments[i] = -1 # -1 means isolated
                    continue
                
                # Start BFS
                queue = deque([i])
                visited[i] = True
                component_size = 0
                
                while queue:
                    curr = queue.popleft()
                    group_assignments[curr] = current_group_id
                    component_size += 1
                    
                    for neighbor in adj_list[curr]:
                        if not visited[neighbor]:
                            visited[neighbor] = True
                            queue.append(neighbor)
                
                if component_size > 1:
                    groups.append({
                        "group_id": current_group_id,
                        "size": component_size
                    })
                    current_group_id += 1
                else:
                    group_assignments[i] = -1 # Should theoretically not hit this because of the if not adj_list[i] check

        # 3. Calculate Metrics
        groups.sort(key=lambda x: x["size"], reverse=True)
        connected_groups = len(groups)
        largest_group_size = groups[0]["size"] if groups else 0
        isolated_objects = sum(1 for a in group_assignments if a == -1)
        
        execution_time = time.time() - start_time
        
        result = {
            "total_objects": n,
            "total_connections": total_connections,
            "connected_groups": connected_groups,
            "largest_group_size": largest_group_size,
            "isolated_objects": isolated_objects,
            "groups": groups,
            "group_assignments": group_assignments,
            "edges": edges
        }
        
        return result, execution_time
