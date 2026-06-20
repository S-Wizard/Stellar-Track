import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Database, Activity, Map, Zap, Settings, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { CelestialObject } from '../../types';

import ReactPlotly from 'react-plotly.js';
const Plot = (ReactPlotly as any).default || ReactPlotly;

interface ThreatObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  threat_score: number;
  threat_level: string;
  nearest_distance: number;
  cluster_id: number;
}

interface ThreatRankingResult {
  total_objects: number;
  execution_time: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  highest_score: number;
  avg_score: number;
  threats: ThreatObject[];
}

interface ThreatRankingViewProps {
  token: string;
}

const ThreatRankingView: React.FC<ThreatRankingViewProps> = ({ token }) => {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  
  // Weights
  const [distanceWeight, setDistanceWeight] = useState<number>(0.5);
  const [densityWeight, setDensityWeight] = useState<number>(0.3);
  const [typeWeight, setTypeWeight] = useState<number>(0.2);
  const [showSettings, setShowSettings] = useState(false);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ThreatRankingResult | null>(null);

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

  const handleRunRanking = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/api/threat-ranking/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          dataset: selectedFile,
          distance_weight: distanceWeight,
          density_weight: densityWeight,
          type_weight: typeWeight
        })
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Threat ranking failed');
      }
      
      const data: ThreatRankingResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getLevelColor = (level: string) => {
    if (level === 'Critical') return 'text-red-500';
    if (level === 'High') return 'text-orange-500';
    if (level === 'Medium') return 'text-yellow-500';
    return 'text-green-500';
  };

  const plotData = useMemo(() => {
    if (!result || result.threats.length === 0) return [];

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

    const markerColors = result.threats.map(t => {
      if (t.threat_level === 'Critical') return 'rgba(239, 68, 68, 0.9)'; // red
      if (t.threat_level === 'High') return 'rgba(249, 115, 22, 0.8)'; // orange
      if (t.threat_level === 'Medium') return 'rgba(234, 179, 8, 0.7)'; // yellow
      return 'rgba(34, 197, 94, 0.5)'; // green
    });

    const x = result.threats.map(t => t.x);
    const y = result.threats.map(t => t.y);
    const symbols = result.threats.map(t => typeSymbols[t.type] || 'circle');
    const sizes = result.threats.map(t => typeSizes[t.type] || 4);
    
    const hovertexts = result.threats.map((t) => 
      `<b>${t.name}</b><br>${t.type}<br>Score: ${t.threat_score} (${t.threat_level})<br>x: ${t.x}  y: ${t.y}`
    );

    return [{
      x,
      y,
      mode: 'markers',
      type: 'scattergl',
      name: 'Threat Objects',
      marker: {
        color: markerColors,
        symbol: symbols,
        size: sizes,
        opacity: 0.8
      },
      hoverinfo: 'text',
      hovertext: hovertexts
    }];
  }, [result]);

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
            <ShieldAlert className="text-red-500" />
            Threat Ranking System
          </h1>
          <p className="text-gray-400 font-mono">Real-time object threat assessment using Max-Heap Priority Queue</p>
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
          className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-lg flex items-center gap-3"
        >
          <ShieldAlert size={20} />
          <span className="font-mono text-sm tracking-widest uppercase font-bold">Threat Assessment Complete</span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        <div className="lg:col-span-1 flex flex-col gap-6">
          <GlassPanel className="p-6 border-t-2 border-red-500">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <Database className="text-red-500" />
              <h2 className="text-xl font-space font-bold">Analysis Controls</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">Select Dataset</label>
                <select
                  value={selectedFile}
                  onChange={e => setSelectedFile(e.target.value)}
                  disabled={loading || files.length === 0}
                  className="w-full bg-black/40 border border-white/10 rounded px-4 py-3 text-white focus:outline-none focus:border-red-500 transition-colors font-mono appearance-none"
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
                  <div className="flex items-center gap-2"><Settings size={14} /> Metric Weights</div>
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
                            <span>Distance Risk</span>
                            <span className="text-red-500">{Math.round(distanceWeight * 100)}%</span>
                          </label>
                          <input type="range" min="0" max="1" step="0.1" value={distanceWeight} onChange={e => setDistanceWeight(parseFloat(e.target.value))} className="w-full accent-red-500" />
                        </div>
                        <div>
                          <label className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                            <span>Density Risk</span>
                            <span className="text-orange-500">{Math.round(densityWeight * 100)}%</span>
                          </label>
                          <input type="range" min="0" max="1" step="0.1" value={densityWeight} onChange={e => setDensityWeight(parseFloat(e.target.value))} className="w-full accent-orange-500" />
                        </div>
                        <div>
                          <label className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                            <span>Object Type Risk</span>
                            <span className="text-yellow-500">{Math.round(typeWeight * 100)}%</span>
                          </label>
                          <input type="range" min="0" max="1" step="0.1" value={typeWeight} onChange={e => setTypeWeight(parseFloat(e.target.value))} className="w-full accent-yellow-500" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={handleRunRanking}
                disabled={loading || !selectedFile}
                className={`w-full relative overflow-hidden group font-space font-bold tracking-widest text-sm py-4 rounded transition-all duration-300 uppercase ${
                  loading || !selectedFile 
                    ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700' 
                    : 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500 hover:text-white'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <Activity className="animate-spin" size={16} />
                    <span>Analyzing...</span>
                  </span>
                ) : 'Run Threat Ranking'}
              </button>
            </div>
          </GlassPanel>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <GlassPanel className="p-6 border-t-2 border-orange-500">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="font-space font-bold text-lg text-white">Summary</h3>
                    <span className="text-orange-500 font-mono text-xs font-bold">{(result.execution_time * 1000).toFixed(2)} ms</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-red-500 uppercase">Critical</div>
                      <div className="text-2xl font-space font-bold text-white">{result.critical_count}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-orange-500 uppercase">High</div>
                      <div className="text-2xl font-space font-bold text-white">{result.high_count}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-yellow-500 uppercase">Medium</div>
                      <div className="text-2xl font-space font-bold text-white">{result.medium_count}</div>
                    </div>
                    <div className="bg-black/20 p-2 rounded border border-white/5">
                      <div className="text-xs font-mono text-green-500 uppercase">Low</div>
                      <div className="text-2xl font-space font-bold text-white">{result.low_count}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-sm font-mono bg-black/20 p-3 rounded">
                    <span className="text-gray-400">Highest Score:</span>
                    <span className="text-red-500 font-bold">{result.highest_score}</span>
                  </div>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-3 flex flex-col gap-6">
          <GlassPanel className="flex-1 min-h-[400px] relative overflow-hidden flex flex-col border-t-2 border-orange-500">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
              <div className="flex items-center gap-2">
                <Map className="text-orange-500" size={18} />
                <h3 className="font-space font-bold tracking-widest text-sm text-white uppercase">Threat Distribution Field</h3>
              </div>
            </div>
            
            <div className="flex-1 w-full relative">
              {result && result.threats.length > 0 ? (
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
                  <p className="font-mono text-sm tracking-widest uppercase">Awaiting Threat Assessment</p>
                </div>
              )}
            </div>
          </GlassPanel>

          {result && (
            <GlassPanel className="p-6">
              <h3 className="font-space font-bold text-lg mb-4 text-white">Threat Leaderboard (Top 20)</h3>
              <div className="space-y-2">
                {result.threats.slice(0, 20).map((t, index) => (
                  <div key={t.id} className="flex justify-between items-center bg-white/5 p-3 rounded text-sm font-mono border-l-4" style={{ borderColor: t.threat_level === 'Critical' ? '#ef4444' : t.threat_level === 'High' ? '#f97316' : t.threat_level === 'Medium' ? '#eab308' : '#22c55e' }}>
                    <div className="flex items-center gap-4">
                      <span className="text-gray-500 font-bold w-6">#{index + 1}</span>
                      <div>
                        <div className="text-white font-bold">{t.name}</div>
                        <div className="text-xs text-gray-400">{t.type}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold ${getLevelColor(t.threat_level)}`}>Score: {t.threat_score}</div>
                      <div className="text-xs text-gray-500">Dist: {t.nearest_distance.toFixed(1)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </GlassPanel>
          )}
        </div>

      </div>
    </motion.div>
  );
};

export default ThreatRankingView;
