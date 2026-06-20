import math
import time
from typing import Dict, Any, List, Tuple

def classify_risk(distance: float) -> str:
    """
    Classify collision risk based on Euclidean distance between two celestial objects.

    Thresholds:
        < 10   → Critical
        < 50   → High
        < 100  → Medium
        else   → Safe
    """
    if distance < 10:
        return "Critical"
    elif distance < 50:
        return "High"
    elif distance < 100:
        return "Medium"
    else:
        return "Safe"


def calculate_distance(point1: Dict[str, Any], point2: Dict[str, Any]) -> float:
    """Calculate the Euclidean distance between two points."""
    return math.sqrt(
        (point2["x"] - point1["x"]) ** 2 +
        (point2["y"] - point1["y"]) ** 2
    )


class ClosestPairDetector:
    """
    Divide & Conquer Closest Pair algorithm.

    Time Complexity:  O(n log n)
    Space Complexity: O(n)
    """

    def _brute_force(self, points: List[Dict[str, Any]]) -> Tuple[float, Dict[str, Any], Dict[str, Any]]:
        min_d = float('inf')
        p1, p2 = None, None
        n = len(points)
        for i in range(n):
            for j in range(i + 1, n):
                d = calculate_distance(points[i], points[j])
                if d < min_d:
                    min_d = d
                    p1, p2 = points[i], points[j]
        return min_d, p1, p2

    def _closest_pair_rec(self, px: List[Dict[str, Any]], py: List[Dict[str, Any]]) -> Tuple[float, Dict[str, Any], Dict[str, Any]]:
        n = len(px)
        if n <= 3:
            return self._brute_force(px)

        mid = n // 2
        mid_point = px[mid]

        qx = px[:mid]
        rx = px[mid:]

        # Create Qy and Ry preserving the Y-sorted order
        qx_ids = set(p['id'] for p in qx)
        qy = []
        ry = []
        for p in py:
            if p['id'] in qx_ids:
                qy.append(p)
            else:
                ry.append(p)

        dl, pair_l1, pair_l2 = self._closest_pair_rec(qx, qy)
        dr, pair_r1, pair_r2 = self._closest_pair_rec(rx, ry)

        if dl < dr:
            d, min_p1, min_p2 = dl, pair_l1, pair_l2
        else:
            d, min_p1, min_p2 = dr, pair_r1, pair_r2

        # Create the strip of points within 'd' from the mid line
        strip = [p for p in py if abs(p["x"] - mid_point["x"]) < d]

        strip_len = len(strip)
        for i in range(strip_len):
            for j in range(i + 1, min(i + 8, strip_len)):
                if (strip[j]["y"] - strip[i]["y"]) >= d:
                    break
                current_d = calculate_distance(strip[i], strip[j])
                if current_d < d:
                    d = current_d
                    min_p1, min_p2 = strip[i], strip[j]

        return d, min_p1, min_p2

    def find_closest_pair(self, points: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Find the closest pair of points using the O(n log n) Divide & Conquer approach.

        Args:
            points: A list of dicts, each containing at least 'id', 'x', and 'y' keys.

        Returns:
            Dictionary with object1, object2, distance, risk_level,
            execution_time, object_count, algorithm, and complexity info.
        """
        n = len(points)
        if n < 2:
            raise ValueError("At least two points are required.")

        start_time = time.time()

        px = sorted(points, key=lambda p: p["x"])
        py = sorted(points, key=lambda p: p["y"])

        min_distance, obj1, obj2 = self._closest_pair_rec(px, py)

        execution_time = time.time() - start_time

        return {
            "success": True,
            "algorithm": "Divide & Conquer",
            "object_count": n,
            "execution_time": round(execution_time, 6),
            "distance": round(min_distance, 4),
            "risk_level": classify_risk(min_distance),
            "object1": obj1,
            "object2": obj2,
            "time_complexity": "O(n log n)",
            "space_complexity": "O(n)",
        }
