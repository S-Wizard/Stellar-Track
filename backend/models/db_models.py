from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    last_login = Column(DateTime, nullable=True)

    datasets = relationship("Dataset", back_populates="creator")

class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    dataset_name = Column(String, index=True)
    filename = Column(String, unique=True, index=True)
    record_count = Column(Integer)
    generation_time = Column(Float)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    creator = relationship("User", back_populates="datasets")
    analysis_runs = relationship("AnalysisRun", back_populates="dataset")

class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"))
    algorithm = Column(String)
    execution_time = Column(Float)
    distance_found = Column(Float, nullable=True)
    risk_level = Column(String, nullable=True)
    boundary_point_count = Column(Integer, nullable=True)
    cluster_count = Column(Integer, nullable=True)
    noise_count = Column(Integer, nullable=True)
    top_threat = Column(String, nullable=True)
    threat_count = Column(Integer, nullable=True)
    connection_threshold = Column(Float, nullable=True)
    group_count = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    dataset = relationship("Dataset", back_populates="analysis_runs")
