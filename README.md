# Space-Themed Spatial Data Analysis & Geometric Optimization

## Phase 1 Refactored: Architecture Migration

The project has been migrated to a modern web architecture, separating the backend simulation engine from the frontend visualization dashboard. Phase 2 (algorithms) has been temporarily stripped down to focus purely on a robust Phase 1 foundation.

### Project Structure
```
Space_DAA_Project/
│
├── frontend/          # React + TypeScript + Vite UI
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── hooks/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/           # FastAPI + Python Backend
│   ├── algorithms/    # For future spatial algorithms
│   ├── data/          # Stores generated CSV datasets
│   ├── models/        # Pydantic schemas
│   ├── services/      # Business logic (e.g., SpaceDatasetGenerator)
│   ├── routes/        # API route handlers
│   ├── main.py        # FastAPI application entry point
│   └── requirements.txt
│
└── README.md
```

### Setup Instructions

#### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install the required Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the FastAPI server:
   ```bash
   fastapi dev main.py
   # OR
   uvicorn main:app --reload
   ```
   The backend API will run on `http://localhost:8000`. You can view the API documentation at `http://localhost:8000/docs`.

#### 2. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install the Node modules:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend UI will run on `http://localhost:5173`.

### Features
- **Mission Control Dashboard**: A deep-space-themed, glassmorphism UI built with Tailwind CSS and Framer Motion.
- **Dataset Generator**: Asynchronously requests the backend to generate celestial objects of varying sizes (100 to 100,000) and displays performance metrics.
- **Interactive Visualization**: Uses Plotly.js to render the celestial coordinate field with full pan/zoom capabilities and custom symbols for Satellites, Space Debris, Asteroids, and Stars.
