export interface CelestialObject {
  id: number;
  name: string;
  type: 'Satellite' | 'Space Debris' | 'Asteroid' | 'Star';
  x: number;
  y: number;
}

export interface GenerateResponse {
  success: boolean;
  filename: string;
  count: number;
  generation_time: number;
}

export interface DatasetListResponse {
  datasets: string[];
}

export interface CollisionAnalysisResponse {
  success: boolean;
  algorithm: string;
  object_count: number;
  execution_time: number;
  distance: number;
  risk_level: 'Critical' | 'High' | 'Medium' | 'Safe';
  object1: CelestialObject;
  object2: CelestialObject;
  time_complexity: string;
  space_complexity: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  created_at: string;
  last_login: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface TestResult {
  feature: string;
  status: 'PASS' | 'FAIL';
  result: string;
}

export interface DatasetMetadata {
  id: number;
  dataset_name: string;
  filename: string;
  record_count: number;
  generation_time: number;
  created_by: number;
  created_at: string;
}

export interface AnalysisRun {
  id: number;
  dataset_id: number;
  algorithm: string;
  execution_time: number;
  distance_found: number;
  risk_level: string;
  created_at: string;
}
