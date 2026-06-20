import time
from algorithms.closest_pair import ClosestPairDetector

points = [
    {"id": 1, "name": "A", "type": "Star", "x": 0, "y": 0},
    {"id": 2, "name": "B", "type": "Star", "x": 3, "y": 4},
    {"id": 3, "name": "C", "type": "Star", "x": 10, "y": 10},
    {"id": 4, "name": "D", "type": "Star", "x": 10, "y": 11},
    {"id": 5, "name": "E", "type": "Star", "x": 20, "y": 20},
]

print("Starting test...")
detector = ClosestPairDetector()
result = detector.find_closest_pair(points)
print("Result:")
print(result)
