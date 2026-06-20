import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactPlotly from 'react-plotly.js';
const Plot = (ReactPlotly as any).default || ReactPlotly;
import {
  Map, Database, Activity, Play, ChevronDown, ChevronUp, Zap, FileText, Hexagon
} from 'lucide-react';
import type { CelestialObject } from '../../types';

interface BoundaryResult {
  success: boolean;
  algorithm: string;
  total_objects: number;
  boundary_points: number;
  execution_time: number;
  hull_points: CelestialObject[];
  time_complexity: string;
  space_complexity: string;
}

const BoundaryMappingView: React.FC = () => {
  const [datasets, setDatasets] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [dataset, setDataset] = useState<CelestialObject[]>([]);
  const [result, setResult] = useState<BoundaryResult | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/dataset/list')
      .then(res => res.json())
      .then(data => {
        if (data.datasets) {
          setDatasets(data.datasets);
          if (data.datasets.length > 0) setSelectedFile(data.datasets[0]);
        }
      })
      .catch(err => console.error("Failed to load datasets:", err));
  }, []);

  const handleRun = async () => {
    if (!selectedFile) return;
    
    setLoading(true);
    setResult(null);
    setError(null);
    
    try {
      // Get auth token
      const tokenStr = localStorage.getItem('auth_token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      
      if (tokenStr) {
        const tokenData = JSON.parse(tokenStr);
        headers['Authorization'] = `Bearer ${tokenData.access_token}`;
      }

      // Load dataset for visualisation
      const dsRes = await fetch(`http://localhost:8000/api/dataset/load/${selectedFile}`, { headers });
      if (!dsRes.ok) throw new Error('Failed to load dataset');
      const dsData: CelestialObject[] = await dsRes.json();
      setDataset(dsData);

      // Run Analysis
      const reqStart = performance.now();
      const res = await fetch('http://localhost:8000/api/boundary-analysis/run', {
        method: 'POST',
        headers,
        body: JSON.stringify({ dataset: selectedFile })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Analysis failed');
      }

      const data: BoundaryResult = await res.json();
      // Add network latency just to make it feel like a real heavy calculation if it's too fast
      const latency = performance.now() - reqStart;
      if (latency < 800) await new Promise(r => setTimeout(r, 800 - latency));
      
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const plotData = useMemo(() => {
    if (dataset.length === 0) return [];
    
    const traces: any[] = [];
    
    // Group base objects by type
    const types = Array.from(new Set(dataset.map(d => d.type)));
    const colorMap: Record<string, string> = {
      'Satellite': '#0ea5e9',   // space-cyan
      'Space Debris': '#f43f5e', // rose-500
      'Asteroid': '#f59e0b',     // amber-500
      'Star': '#eab308'          // yellow-500
    };
    const typeSymbols: Record<string, string> = {
      Satellite: 'triangle-up',
      'Space Debris': 'circle',
      Asteroid: 'square',
      Star: 'star',
    };
    const typeSizes: Record<string, number> = {
      Satellite: 6,
      'Space Debris': 4,
      Asteroid: 8,
      Star: 10,
    };

    types.forEach(type => {
      const filtered = dataset.filter(d => d.type === type);
      traces.push({
        x: filtered.map(d => d.x),
        y: filtered.map(d => d.y),
        mode: 'markers',
        type: 'scattergl',
        name: type,
        marker: {
          color: colorMap[type] || '#ffffff',
          symbol: typeSymbols[type] || 'circle',
          size: typeSizes[type] || 4,
          opacity: 0.6
        },
        hoverinfo: 'text',
        hovertext: filtered.map(d => `${d.name} (${type})<br>x: ${d.x}  y: ${d.y}`)
      });
    });

    // If result exists, draw the boundary convex hull
    if (result && result.hull_points) {
      traces.push({
        x: result.hull_points.map(p => p.x),
        y: result.hull_points.map(p => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Constellation Boundary',
        line: {
          color: '#00f0ff', // Cyber cyan
          width: 3,
          dash: 'solid'
        },
        marker: {
          color: '#00f0ff',
          size: 8,
          symbol: 'diamond',
          line: {
            color: '#ffffff',
            width: 1
          }
        },
        hoverinfo: 'text',
        hovertext: result.hull_points.map(p => `Hull Vertex: ${p.name} (${p.type})<br>x: ${p.x}  y: ${p.y}`)
      });
    }

    return traces;
  }, [dataset, result]);

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 h-full">
        
        {/* Left Column - Controls & Results */}
        <div className="w-full lg:w-1/3 flex flex-col space-y-6">
          
          {/* Control Panel */}
          <div className="bg-space-darker border border-space-blue/30 rounded-xl overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-space-blue/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
            
            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-black/40">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-space-cyan/10 rounded-lg text-space-cyan">
                  <Map size={20} />
                </div>
                <h3 className="font-space font-bold text-white tracking-wide">BOUNDARY MAPPING</h3>
              </div>
            </div>
            
            <div className="p-5 space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-mono text-space-cyan uppercase tracking-wider flex items-center space-x-2">
                  <Database size={14} />
                  <span>Target Dataset</span>
                </label>
                <div className="relative">
                  <select
                    className="w-full bg-black/50 border border-space-blue/50 text-gray-200 text-sm rounded-lg focus:ring-space-cyan focus:border-space-cyan block p-3 appearance-none font-mono"
                    value={selectedFile}
                    onChange={(e) => setSelectedFile(e.target.value)}
                    disabled={loading}
                  >
                    <option value="" disabled>Select a dataset array...</option>
                    {datasets.map(ds => (
                      <option key={ds} value={ds}>{ds}</option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-space-blue">
                    <ChevronDown size={16} />
                  </div>
                </div>
              </div>

              <button
                onClick={handleRun}
                disabled={loading || !selectedFile}
                className={`w-full relative overflow-hidden group font-space font-bold tracking-widest text-sm py-4 rounded-lg transition-all duration-300 ${
                  loading || !selectedFile 
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700' 
                    : 'bg-transparent text-space-cyan border border-space-cyan hover:bg-space-cyan/10'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <div className="w-4 h-4 border-2 border-gray-500 border-t-space-cyan rounded-full animate-spin"></div>
                    <span>ANALYZING BOUNDARY...</span>
                  </span>
                ) : (
                  <span className="flex items-center justify-center space-x-2">
                    <Play size={16} className="group-hover:scale-110 transition-transform" />
                    <span>RUN BOUNDARY ANALYSIS</span>
                  </span>
                )}
              </button>
              
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs font-mono">
                  ERROR: {error}
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-space-darker border border-space-cyan/30 rounded-xl overflow-hidden shadow-[0_0_15px_rgba(0,240,255,0.1)]"
              >
                <div className="bg-space-cyan/10 p-4 border-b border-space-cyan/20 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Hexagon size={18} className="text-space-cyan" />
                    <h3 className="font-space font-bold text-space-cyan uppercase text-sm">Constellation Boundary Generated</h3>
                  </div>
                  <span className="px-2 py-1 bg-space-cyan/20 text-space-cyan text-[10px] font-mono rounded uppercase">Success</span>
                </div>
                
                <div className="p-5 space-y-6">
                  {/* Primary Metrics Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/40 p-4 rounded-lg border border-white/5">
                      <p className="text-[10px] font-mono text-gray-400 uppercase mb-1">Total Objects</p>
                      <p className="text-xl font-space font-bold text-white">{result.total_objects.toLocaleString()}</p>
                    </div>
                    
                    <div className="bg-black/40 p-4 rounded-lg border border-space-cyan/30 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-1">
                         <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-space-cyan opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-space-cyan"></span>
                         </span>
                      </div>
                      <p className="text-[10px] font-mono text-space-cyan uppercase mb-1">Boundary Points</p>
                      <p className="text-xl font-space font-bold text-space-cyan">{result.boundary_points}</p>
                    </div>
                  </div>

                  {/* Performance Metrics */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-mono text-gray-400 uppercase flex items-center space-x-2">
                      <Activity size={14} />
                      <span>Telemetry Data</span>
                    </h4>
                    
                    <div className="bg-black/40 rounded-lg border border-white/5 divide-y divide-white/5 font-mono text-xs">
                      <div className="p-3 flex justify-between items-center">
                        <span className="text-gray-500">Execution Time</span>
                        <span className="text-green-400">{(result.execution_time * 1000).toFixed(2)} ms</span>
                      </div>
                      <div className="p-3 flex justify-between items-center">
                        <span className="text-gray-500">Algorithm</span>
                        <span className="text-white">{result.algorithm}</span>
                      </div>
                      <div className="p-3 flex justify-between items-center">
                        <span className="text-gray-500">Time Complexity</span>
                        <span className="text-white">{result.time_complexity}</span>
                      </div>
                      <div className="p-3 flex justify-between items-center">
                        <span className="text-gray-500">Space Complexity</span>
                        <span className="text-white">{result.space_complexity}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Right Column - Visualization */}
        <div className="w-full lg:w-2/3 flex flex-col space-y-6">
          <div className="bg-space-darker border border-space-blue/30 rounded-xl overflow-hidden flex-1 flex flex-col relative group">
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/40 z-10">
              <div className="flex items-center space-x-3">
                <Zap size={18} className="text-space-cyan" />
                <h3 className="font-space font-bold text-white tracking-wide text-sm">SPATIAL RENDER</h3>
              </div>
              {result && (
                <div className="flex items-center space-x-2 bg-space-cyan/10 px-3 py-1.5 rounded-full border border-space-cyan/20">
                  <span className="w-2 h-2 rounded-full bg-space-cyan animate-pulse"></span>
                  <span className="text-[10px] font-mono text-space-cyan tracking-wider uppercase">Active</span>
                </div>
              )}
            </div>
            
            <div className="flex-1 relative bg-black/80">
              {/* Background decorative elements */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-space-blue/5 via-black to-black pointer-events-none"></div>
              
              {dataset.length > 0 ? (
                <Plot
                  data={plotData}
                  layout={{
                    autosize: true,
                    margin: { t: 20, r: 20, b: 40, l: 40 },
                    paper_bgcolor: 'rgba(0,0,0,0)',
                    plot_bgcolor: 'rgba(0,0,0,0)',
                    xaxis: { 
                      gridcolor: 'rgba(255,255,255,0.05)',
                      zerolinecolor: 'rgba(255,255,255,0.1)',
                      tickfont: { color: 'rgba(255,255,255,0.5)', family: 'monospace' },
                      title: { text: 'X Coordinate', font: { color: 'rgba(255,255,255,0.3)', size: 10 } }
                    },
                    yaxis: { 
                      gridcolor: 'rgba(255,255,255,0.05)',
                      zerolinecolor: 'rgba(255,255,255,0.1)',
                      tickfont: { color: 'rgba(255,255,255,0.5)', family: 'monospace' },
                      title: { text: 'Y Coordinate', font: { color: 'rgba(255,255,255,0.3)', size: 10 } }
                    },
                    showlegend: true,
                    legend: {
                      font: { color: 'rgba(255,255,255,0.7)', family: 'monospace', size: 10 },
                      bgcolor: 'rgba(0,0,0,0.5)',
                      bordercolor: 'rgba(255,255,255,0.1)',
                      borderwidth: 1
                    },
                    hovermode: 'closest'
                  }}
                  useResizeHandler={true}
                  style={{ width: '100%', height: '100%' }}
                  config={{ 
                    responsive: true, 
                    displayModeBar: true,
                    scrollZoom: true,
                    displaylogo: false,
                    modeBarButtonsToRemove: [
                      'lasso2d', 'select2d',
                      'hoverClosestCartesian', 'hoverCompareCartesian',
                    ]
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center flex-col text-gray-600">
                  <Hexagon size={48} className="mb-4 opacity-20" />
                  <p className="font-mono text-sm uppercase tracking-widest">Awaiting Analysis Parameters</p>
                </div>
              )}
            </div>
          </div>

          {/* Algorithm Documentation Panel */}
          <div className="bg-space-darker border border-space-blue/30 rounded-xl overflow-hidden">
            <button 
              onClick={() => setDetailsOpen(!detailsOpen)}
              className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <FileText size={18} className="text-gray-400" />
                <span className="font-space font-bold text-gray-300 text-sm tracking-wide">ALGORITHM DETAILS</span>
              </div>
              {detailsOpen ? <ChevronUp size={18} className="text-gray-500" /> : <ChevronDown size={18} className="text-gray-500" />}
            </button>
            
            <AnimatePresence>
              {detailsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-6 pt-0 border-t border-white/5 text-sm text-gray-400 space-y-4">
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Algorithm</h4>
                      <p className="text-white">Graham Scan Convex Hull</p>
                    </div>
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Purpose</h4>
                      <p>Determine the outer boundary of a celestial coordinate field by identifying the subset of points that form the smallest enclosing convex polygon.</p>
                    </div>
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Time Complexity</h4>
                      <p className="text-white font-mono">O(n log n)</p>
                    </div>
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Space Complexity</h4>
                      <p className="text-white font-mono">O(n)</p>
                    </div>
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Applications</h4>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>Space navigation</li>
                        <li>Coverage analysis</li>
                        <li>Hazard perimeter mapping</li>
                        <li>Spatial region identification</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>
    </div>
  );
};

export default BoundaryMappingView;
