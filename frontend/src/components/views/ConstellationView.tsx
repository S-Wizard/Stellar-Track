import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Database, Activity, Map, Zap, Settings, AlertTriangle, Layers } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { CelestialObject } from '../../types';

import ReactPlotly from 'react-plotly.js';
const Plot = (ReactPlotly as any).default || ReactPlotly;

interface GroupStat {
  group_id: number;
  size: number;
}

interface Edge {
  source: number;
  target: number;
}

interface ConstellationResult {
  total_objects: number;
  total_connections: number;
  connected_groups: number;
  largest_group_size: number;
  isolated_objects: number;
  execution_time: number;
  groups: GroupStat[];
  group_assignments: number[];
  edges: Edge[];
}

interface ConstellationViewProps {
  token: string;
}

const ConstellationView: React.FC<ConstellationViewProps> = ({ token }) => {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [dataset, setDataset] = useState<CelestialObject[]>([]);
  
  const [connectionThreshold, setConnectionThreshold] = useState<number>(30.0);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConstellationResult | null>(null);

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
        setResult(null); // Clear previous results
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadDataset();
  }, [selectedFile, token]);

  const handleRunAnalysis = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/api/constellation-analysis/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          dataset: selectedFile,
          connection_threshold: connectionThreshold
        })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Analysis failed');
      }
      
      const data: ConstellationResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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

    if (!result) {
      return [{
        x: dataset.map(d => d.x),
        y: dataset.map(d => d.y),
        mode: 'markers',
        type: 'scattergl',
        name: 'Objects',
        marker: {
          color: 'rgba(255,255,255,0.2)',
          symbol: dataset.map(d => typeSymbols[d.type] || 'circle'),
          size: dataset.map(d => typeSizes[d.type] || 4),
        },
        hoverinfo: 'text',
        hovertext: dataset.map(d => `${d.name} (${d.type})<br>x: ${d.x}  y: ${d.y}`)
      }];
    }

    const traces: any[] = [];

    // 1. Edges Trace (Performance optimized single trace with null gaps)
    if (result.edges.length > 0) {
      const edgeX: (number | null)[] = [];
      const edgeY: (number | null)[] = [];
      
      result.edges.forEach(e => {
        edgeX.push(dataset[e.source].x, dataset[e.target].x, null);
        edgeY.push(dataset[e.source].y, dataset[e.target].y, null);
      });

      traces.push({
        x: edgeX,
        y: edgeY,
        mode: 'lines',
        type: 'scattergl',
        line: { color: 'rgba(255,255,255,0.1)', width: 1 },
        hoverinfo: 'none',
        showlegend: false
      });
    }

    // 2. Nodes Trace
    const groupColors: Record<number, string> = {};
    result.groups.forEach(g => {
      const hue = Math.floor(Math.random() * 360);
      groupColors[g.group_id] = `hsl(${hue}, 70%, 60%)`;
    });

    const nodeColors = result.group_assignments.map(a => 
      a === -1 ? 'rgba(100,100,100,0.5)' : groupColors[a]
    );

    const symbols = dataset.map(d => typeSymbols[d.type] || 'circle');
    const sizes = dataset.map(d => typeSizes[d.type] || 4);
    
    // Count connections per node for hover
    const connectionCounts = new Array(dataset.length).fill(0);
    result.edges.forEach(e => {
      connectionCounts[e.source]++;
      connectionCounts[e.target]++;
    });

    const hovertexts = dataset.map((d, i) => {
      const groupStr = result.group_assignments[i] === -1 ? 'Isolated' : `Group ${result.group_assignments[i]}`;
      return `<b>${d.name}</b><br>${d.type}<br>ID: ${groupStr}<br>Connections: ${connectionCounts[i]}<br>x: ${d.x}  y: ${d.y}`;
    });

    traces.push({
      x: dataset.map(d => d.x),
      y: dataset.map(d => d.y),
      mode: 'markers',
      type: 'scattergl',
      name: 'Nodes',
      marker: {
        color: nodeColors,
        symbol: symbols,
        size: sizes,
        opacity: 0.9
      },
      hoverinfo: 'text',
      hovertext: hovertexts,
      showlegend: false
    });

    return traces;
  }, [dataset, result]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-space font-bold text-white mb-2 flex items-center gap-3">
            <Network className="text-space-pink" />
            Constellation Analyzer
          </h1>
          <p className="text-gray-400 font-mono">Graph theory network extraction (BFS/DFS Connected Components)</p>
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
          className="bg-space-pink/10 border border-space-pink/30 text-space-pink p-4 rounded-lg flex items-center gap-3"
        >
          <Network size={20} />
          <span className="font-mono text-sm tracking-widest uppercase font-bold">Network Analysis Complete</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        <div className="lg:col-span-1 flex flex-col gap-6">
          <GlassPanel className="p-6 border-t-2 border-space-pink">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <Database className="text-space-pink" />
              <h2 className="text-xl font-space font-bold">Analysis Controls</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">Select Dataset</label>
                <select
                  value={selectedFile}
                  onChange={e => setSelectedFile(e.target.value)}
                  disabled={loading || files.length === 0}
                  className="w-full bg-black/40 border border-white/10 rounded px-4 py-3 text-white focus:outline-none focus:border-space-pink transition-colors font-mono appearance-none"
                >
                  {files.length === 0 && <option value="">No datasets available</option>}
                  {files.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              <div>
                <label className="flex justify-between text-xs font-mono text-gray-400 mb-1 uppercase tracking-wider">
                  <span>Connection Threshold</span>
                  <span className="text-space-pink">{connectionThreshold}</span>
                </label>
                <input 
                  type="range" min="5" max="100" step="1"
                  value={connectionThreshold} 
                  onChange={e => setConnectionThreshold(parseFloat(e.target.value))}
                  className="w-full accent-space-pink"
                />
              </div>

              <button
                onClick={handleRunAnalysis}
                disabled={loading || !selectedFile}
                className={`w-full relative overflow-hidden group font-space font-bold tracking-widest text-sm py-4 rounded transition-all duration-300 uppercase ${
                  loading || !selectedFile 
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700' 
                    : 'bg-space-pink/20 text-space-pink border border-space-pink/50 hover:bg-space-pink hover:text-white'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <Activity className="animate-spin" size={16} />
                    <span>Analyzing...</span>
                  </span>
                ) : 'Run Analysis'}
              </button>
            </div>
          </GlassPanel>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <GlassPanel className="p-6 border-t-2 border-space-blue">
                  <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <Zap className="text-space-blue" />
                      <h3 className="font-space font-bold text-lg text-white">Network Metrics</h3>
                    </div>
                    <span className="text-space-blue font-mono text-xs font-bold">{(result.execution_time * 1000).toFixed(2)} ms</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-gray-500 uppercase">Total Objects</div>
                      <div className="text-xl font-space font-bold text-white">{result.total_objects}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-gray-500 uppercase">Connections</div>
                      <div className="text-xl font-space font-bold text-space-pink">{result.total_connections}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-gray-500 uppercase">Connected Groups</div>
                      <div className="text-xl font-space font-bold text-space-cyan">{result.connected_groups}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-gray-500 uppercase">Isolated Objects</div>
                      <div className="text-xl font-space font-bold text-gray-400">{result.isolated_objects}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-sm font-mono bg-black/20 p-3 rounded">
                    <span className="text-gray-400">Largest Constellation:</span>
                    <span className="text-white font-bold">{result.largest_group_size} objects</span>
                  </div>
                </GlassPanel>

                <GlassPanel className="p-6 mt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Layers className="text-space-purple" size={18} />
                    <h3 className="font-space font-bold text-lg text-white">Group Summary</h3>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
                    {result.groups.slice(0, 10).map((g) => (
                      <div key={g.group_id} className="flex justify-between items-center bg-white/5 p-2 rounded text-sm font-mono">
                        <span className="text-gray-300">Group {g.group_id}</span>
                        <span className="text-space-cyan">{g.size} objects</span>
                      </div>
                    ))}
                    {result.groups.length === 0 && (
                      <div className="text-gray-500 font-mono text-sm text-center py-4">No connected groups found</div>
                    )}
                  </div>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-3">
          <GlassPanel className="h-full min-h-[600px] relative overflow-hidden flex flex-col border-t-2 border-space-cyan">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-2">
                <Map className="text-space-cyan" size={18} />
                <h3 className="font-space font-bold tracking-widest text-sm text-white uppercase">Graph Visualization</h3>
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
                      tickfont: { color: 'rgba(255,255,255,0.5)', family: 'monospace' }
                    },
                    yaxis: { 
                      gridcolor: 'rgba(255,255,255,0.05)',
                      zerolinecolor: 'rgba(255,255,255,0.1)',
                      tickfont: { color: 'rgba(255,255,255,0.5)', family: 'monospace' },
                      scaleanchor: 'x', 
                      scaleratio: 1 
                    },
                    showlegend: false,
                    hovermode: 'closest',
                    dragmode: 'pan',
                  }}
                  useResizeHandler={true}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
                  config={{ responsive: true, displayModeBar: true, scrollZoom: true, displaylogo: false }}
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

export default ConstellationView;
