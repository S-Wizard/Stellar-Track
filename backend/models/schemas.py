from pydantic import BaseModel
from typing import List, Optional

class GenerateRequest(BaseModel):
    size: int

class GenerateResponse(BaseModel):
    success: bool
    filename: str
    count: int
    generation_time: float

class CelestialObject(BaseModel):
    id: int
    name: str
    type: str
    x: float
    y: float

class DatasetLoadResponse(BaseModel):
    data: List[CelestialObject]

class DatasetListResponse(BaseModel):
    datasets: List[str]

class DatasetMetadata(BaseModel):
    id: int
    dataset_name: str
    filename: str
    record_count: int
    generation_time: float
    created_at: str

class DatasetMetadataListResponse(BaseModel):
    datasets: List[DatasetMetadata]

class CollisionAnalysisRequest(BaseModel):
    dataset: str

class BoundaryAnalysisRequest(BaseModel):
    dataset: str

class ClusteringRequest(BaseModel):
    dataset: str
    epsilon: float = 15.0
    min_samples: int = 4

class ClusterStat(BaseModel):
    cluster_id: int
    size: int

class ClusteringResponse(BaseModel):
    total_objects: int
    cluster_count: int
    noise_objects: int
    execution_time: float
    clusters: List[ClusterStat]
    assignments: List[int]

class ThreatRankingRequest(BaseModel):
    dataset: str
    distance_weight: float = 0.5
    density_weight: float = 0.3
    type_weight: float = 0.2

class ThreatObject(BaseModel):
    id: int
    name: str
    type: str
    x: float
    y: float
    threat_score: int
    threat_level: str
    nearest_distance: float
    cluster_id: int

class ThreatRankingResponse(BaseModel):
    total_objects: int
    execution_time: float
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int
    highest_score: int
    avg_score: int
    threats: List[ThreatObject]

class ConstellationRequest(BaseModel):
    dataset: str
    connection_threshold: float = 30.0

class GroupStat(BaseModel):
    group_id: int
    size: int

class Edge(BaseModel):
    source: int
    target: int

class ConstellationResponse(BaseModel):
    total_objects: int
    total_connections: int
    connected_groups: int
    largest_group_size: int
    isolated_objects: int
    execution_time: float
    groups: List[GroupStat]
    group_assignments: List[int]
    edges: List[Edge]

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: str | None = None
    last_login: str | None = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class AnalysisRunMetadata(BaseModel):
    id: int
    algorithm: str
    dataset_name: str
    execution_time: float
    risk_level: Optional[str]
    created_at: str

class DashboardStatsResponse(BaseModel):
    total_datasets: int
    total_objects: int
    total_analyses: int
    latest_analysis_status: str
    latest_analysis_time: Optional[str] = None
    recent_datasets: List[DatasetMetadata]
    recent_analyses: List[AnalysisRunMetadata]
