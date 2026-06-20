import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, Activity, Map, Zap, Layers, Settings, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { CelestialObject } from '../../types';

import ReactPlotly from 'react-plotly.js';
const Plot = (ReactPlotly as any).default || ReactPlotly;

interface ClusterStat {
  cluster_id: number;
  size: number;
}

interface ClusteringResult {
  total_objects: number;
  cluster_count: number;
  noise_objects: number;
  execution_time: number;
  clusters: ClusterStat[];
  assignments: number[];
}

interface ClusteringViewProps {
  token: string;
}

const ClusteringView: React.FC<ClusteringViewProps> = ({ token }) => {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [dataset, setDataset] = useState<CelestialObject[]>([]);
  
  // Algorithm Parameters
  const [epsilon, setEpsilon] = useState<number>(15.0);
  const [minSamples, setMinSamples] = useState<number>(4);
  const [showSettings, setShowSettings] = useState(false);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClusteringResult | null>(null);

  // Fetch available datasets on mount
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/dataset/list', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setFiles(data.datasets || []);
          if (data.datasets && data.datasets.length > 0) {
            setSelectedFile(data.datasets[0]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch datasets", err);
      }
    };
    fetchFiles();
  }, [token]);

  // Load dataset when selected file changes
  useEffect(() => {
    if (!selectedFile) {
      setDataset([]);
      return;
    }
    const loadDataset = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`http://localhost:8000/api/dataset/load/${selectedFile}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error("Failed to load dataset");
        const data = await res.json();
        setDataset(data);
        setResult(null); // Clear previous results when dataset changes
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadDataset();
  }, [selectedFile, token]);

  const handleRunClustering = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/api/clustering/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          dataset: selectedFile,
          epsilon,
          min_samples: minSamples
        })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Clustering failed');
      }
      
      const data: ClusteringResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Generate Plot Data
  const plotData = useMemo(() => {
    if (!dataset || dataset.length === 0) return [];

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

    // If no clustering result yet, show everything in grey
    if (!result) {
      return [{
        x: dataset.map(d => d.x),
        y: dataset.map(d => d.y),
        mode: 'markers',
        type: 'scattergl',
        name: 'Unclustered Objects',
        marker: {
          color: 'rgba(255,255,255,0.2)',
          symbol: dataset.map(d => typeSymbols[d.type] || 'circle'),
          size: dataset.map(d => typeSizes[d.type] || 4),
        },
        hoverinfo: 'text',
        hovertext: dataset.map(d => `${d.name} (${d.type})<br>x: ${d.x}  y: ${d.y}`)
      }];
    }

    // Assign random, bright colors to each cluster ID
    const clusterColors: Record<number, string> = {};
    result.clusters.forEach(c => {
      // Generate a vibrant HSL color
      const hue = Math.floor(Math.random() * 360);
      clusterColors[c.cluster_id] = `hsl(${hue}, 80%, 60%)`;
    });

    const x = dataset.map(d => d.x);
    const y = dataset.map(d => d.y);
    const symbols = dataset.map(d => typeSymbols[d.type] || 'circle');
    const sizes = dataset.map(d => typeSizes[d.type] || 4);
    
    const colors = result.assignments.map(a => 
      a === -1 ? 'rgba(100,100,100,0.5)' : clusterColors[a]
    );

    const hovertexts = dataset.map((d, i) => {
      const clusterStr = result.assignments[i] === -1 ? 'Noise' : `Cluster ${result.assignments[i]}`;
      return `<b>${d.name}</b><br>${d.type}<br>ID: ${clusterStr}<br>x: ${d.x}  y: ${d.y}`;
    });

    return [{
      x,
      y,
      mode: 'markers',
      type: 'scattergl',
      name: 'Clustered Objects',
      marker: {
        color: colors,
        symbol: symbols,
        size: sizes,
        opacity: 0.8
      },
      hoverinfo: 'text',
      hovertext: hovertexts
    }];
  }, [dataset, result]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-space font-bold text-white mb-2">Space Region Clustering</h1>
          <p className="text-gray-400 font-mono">DBSCAN Density-Based Spatial Clustering of Applications with Noise</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertTriangle size={20} />
          <span className="font-mono text-sm">{error}</span>
        </div>
      )}

      {result && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-space-purple/10 border border-space-purple/30 text-space-purple p-4 rounded-lg flex items-center gap-3"
        >
          <Layers size={20} />
          <span className="font-mono text-sm tracking-widest uppercase font-bold">Orbital Region Analysis Complete</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Column: Controls & Metrics */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          <GlassPanel className="p-6 border-t-2 border-space-purple">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <Database className="text-space-purple" />
              <h2 className="text-xl font-space font-bold">Parameters</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">Select Dataset</label>
                <select
                  value={selectedFile}
                  onChange={e => setSelectedFile(e.target.value)}
                  disabled={loading || files.length === 0}
                  className="w-full bg-black/40 border border-white/10 rounded px-4 py-3 text-white focus:outline-none focus:border-space-purple transition-colors font-mono appearance-none"
                >
                  {files.length === 0 && <option value="">No datasets available</option>}
                  {files.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              <div className="border border-white/10 rounded-lg overflow-hidden bg-black/20">
                <button 
                  onClick={() => setShowSettings(!showSettings)}
                  className="w-full flex items-center justify-between p-3 text-sm font-mono text-gray-300 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-2"><Settings size={14} /> Advanced Settings</div>
                  {showSettings ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                <AnimatePresence>
                  {showSettings && (
                    <motion.div 
                      initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 space-y-4 border-t border-white/5 mt-2">
                        <div>
                          <label className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                            <span>Epsilon (Radius)</span>
                            <span className="text-space-purple">{epsilon}</span>
                          </label>
                          <input 
                            type="range" min="5" max="50" step="1"
                            value={epsilon} onChange={e => setEpsilon(parseFloat(e.target.value))}
                            className="w-full accent-space-purple"
                          />
                        </div>
                        <div>
                          <label className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                            <span>Min Samples</span>
                            <span className="text-space-purple">{minSamples}</span>
                          </label>
                          <input 
                            type="range" min="2" max="20" step="1"
                            value={minSamples} onChange={e => setMinSamples(parseInt(e.target.value))}
                            className="w-full accent-space-purple"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={handleRunClustering}
                disabled={loading || !selectedFile}
                className={`w-full relative overflow-hidden group font-space font-bold tracking-widest text-sm py-4 rounded transition-all duration-300 uppercase ${
                  loading || !selectedFile 
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700' 
                    : 'bg-space-purple/20 text-space-purple border border-space-purple/50 hover:bg-space-purple hover:text-white'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <Activity className="animate-spin" size={16} />
                    <span>Processing...</span>
                  </span>
                ) : 'Run Clustering'}
              </button>
            </div>
          </GlassPanel>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <GlassPanel className="p-6 border-t-2 border-space-teal">
                  <div className="flex items-center gap-3 mb-4 border-b border-white/10 pb-4">
                    <Zap className="text-space-teal" />
                    <h3 className="text-xl font-space font-bold">Execution Metrics</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/20 p-3 rounded border border-white/5 text-center">
                      <div className="text-3xl font-space font-bold text-white mb-1">{result.cluster_count}</div>
                      <div className="text-xs font-mono text-gray-500 uppercase">Active Clusters</div>
                    </div>
                    <div className="bg-black/20 p-3 rounded border border-white/5 text-center">
                      <div className="text-3xl font-space font-bold text-gray-400 mb-1">{result.noise_objects}</div>
                      <div className="text-xs font-mono text-gray-500 uppercase">Noise Objects</div>
                    </div>
                  </div>
                  <div className="mt-4 bg-black/20 p-3 rounded border border-white/5 flex justify-between items-center font-mono text-sm">
                    <span className="text-gray-500">Execution Time</span>
                    <span className="text-space-teal font-bold">{(result.execution_time * 1000).toFixed(2)} ms</span>
                  </div>
                </GlassPanel>

                <GlassPanel className="p-6 mt-6">
                  <h3 className="font-space font-bold text-lg mb-4 text-white">Largest Clusters</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                    {result.clusters.slice(0, 10).map((c) => (
                      <div key={c.cluster_id} className="flex justify-between items-center bg-white/5 p-2 rounded text-sm font-mono">
                        <span className="text-gray-300">Cluster {c.cluster_id}</span>
                        <span className="text-space-purple">{c.size} objects</span>
                      </div>
                    ))}
                    {result.clusters.length === 0 && (
                      <div className="text-gray-500 font-mono text-sm text-center py-4">No clusters found</div>
                    )}
                  </div>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Visualization Map */}
        <div className="lg:col-span-3">
          <GlassPanel className="h-full min-h-[600px] relative overflow-hidden flex flex-col border-t-2 border-space-cyan">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-2">
                <Map className="text-space-cyan" size={18} />
                <h3 className="font-space font-bold tracking-widest text-sm text-white uppercase">Spatial Distribution Field</h3>
              </div>
            </div>
            
            <div className="flex-1 w-full relative">
              {dataset.length > 0 ? (
                <Plot
                  data={plotData as any}
                  layout={{
                    autosize: true,
                    paper_bgcolor: 'transparent',
                    plot_bgcolor: 'transparent',
                    margin: { t: 20, r: 20, b: 40, l: 40 },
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
                      title: { text: 'Y Coordinate', font: { color: 'rgba(255,255,255,0.3)', size: 10 } },
                      scaleanchor: 'x', 
                      scaleratio: 1 
                    },
                    showlegend: false, // Too many clusters to show in legend gracefully
                    hovermode: 'closest',
                    dragmode: 'pan',
                  }}
                  useResizeHandler={true}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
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
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-600">
                  <Map size={48} className="mb-4 opacity-20" />
                  <p className="font-mono text-sm tracking-widest uppercase">Awaiting Dataset Selection</p>
                </div>
              )}
            </div>
          </GlassPanel>
        </div>

      </div>
    </motion.div>
  );
};

export default ClusteringView;
