import math
import time
from typing import Dict, Any, List

def polar_angle(p0: Dict[str, Any], p1: Dict[str, Any]) -> float:
    return math.atan2(p1["y"] - p0["y"], p1["x"] - p0["x"])

def distance_sq(p0: Dict[str, Any], p1: Dict[str, Any]) -> float:
    return (p0["x"] - p1["x"])**2 + (p0["y"] - p1["y"])**2

def ccw(p1: Dict[str, Any], p2: Dict[str, Any], p3: Dict[str, Any]) -> float:
    """
    Determine the orientation of the ordered triplet (p1, p2, p3).
    Returns:
       > 0 if counter-clockwise (left turn)
       < 0 if clockwise (right turn)
      == 0 if collinear
    """
    return (p2["x"] - p1["x"]) * (p3["y"] - p1["y"]) - (p2["y"] - p1["y"]) * (p3["x"] - p1["x"])


class ConvexHullGenerator:
    """
    Graham Scan Convex Hull algorithm for Constellation Boundary Mapping.

    Time Complexity:  O(n log n)
    Space Complexity: O(n)
    """

    def generate_hull(self, points: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Generate the convex hull boundary for a given set of celestial objects.

        Args:
            points: A list of dicts, each containing at least 'id', 'x', and 'y'.

        Returns:
            Dictionary with hull_points, total_objects, boundary_points,
            execution_time, algorithm, and complexity info.
        """
        n = len(points)
        if n < 3:
            raise ValueError("At least three points are required to form a convex hull boundary.")

        start_time = time.time()

        # Step 1: Find the point with the lowest y-coordinate (and lowest x if tie)
        p0 = min(points, key=lambda p: (p["y"], p["x"]))

        # Step 2: Sort the remaining points based on polar angle with p0
        def sort_key(p):
            angle = polar_angle(p0, p)
            dist = distance_sq(p0, p)
            return (angle, dist)

        sorted_points = [p for p in points if p["id"] != p0["id"]]
        sorted_points.sort(key=sort_key)
        
        # Filter out collinear points, keeping only the furthest one for each angle
        filtered_points = []
        for i in range(len(sorted_points)):
            if i < len(sorted_points) - 1 and ccw(p0, sorted_points[i], sorted_points[i+1]) == 0:
                continue
            filtered_points.append(sorted_points[i])

        if len(filtered_points) < 2:
            raise ValueError("Not enough non-collinear points to form a convex hull.")

        # Step 3: Initialize the stack with the first three points
        stack = [p0, filtered_points[0], filtered_points[1]]

        # Step 4: Process the remaining points
        for i in range(2, len(filtered_points)):
            # Remove top of stack while the angle formed by points is not counter-clockwise
            while len(stack) > 1 and ccw(stack[-2], stack[-1], filtered_points[i]) <= 0:
                stack.pop()
            stack.append(filtered_points[i])

        # Append p0 at the end to close the polygon loop for visualization
        if stack[-1]["id"] != p0["id"]:
            stack.append(p0)

        execution_time = time.time() - start_time

        return {
            "success": True,
            "algorithm": "Graham Scan",
            "total_objects": n,
            "boundary_points": len(stack) - 1, # Exclude the duplicated closing point
            "execution_time": round(execution_time, 6),
            "hull_points": stack,
            "time_complexity": "O(n log n)",
            "space_complexity": "O(n)"
        }
