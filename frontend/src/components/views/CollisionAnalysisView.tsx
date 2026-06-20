import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactPlotly from 'react-plotly.js';
const Plot = (ReactPlotly as any).default || ReactPlotly;
import {
  Crosshair, AlertTriangle, ShieldAlert, ShieldCheck, ShieldX,
  Database, Activity, Play, ChevronDown, ChevronUp, Zap, FileText
} from 'lucide-react';
import type { CelestialObject, DatasetListResponse, CollisionAnalysisResponse } from '../../types';
import GlassPanel from '../layout/GlassPanel';

/* ──────────────────────────────────────────────
   Risk colour helpers
   ────────────────────────────────────────────── */
const riskMeta: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; label: string }> = {
  Critical: { color: 'text-red-400',    bg: 'bg-red-500/10',    border: 'border-red-500/50',  icon: <ShieldX size={28} />,    label: 'CRITICAL RISK' },
  High:     { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/50', icon: <ShieldAlert size={28} />, label: 'HIGH RISK' },
  Medium:   { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/50', icon: <AlertTriangle size={28} />, label: 'MEDIUM RISK' },
  Safe:     { color: 'text-green-400',  bg: 'bg-green-500/10',  border: 'border-green-500/50',  icon: <ShieldCheck size={28} />, label: 'SAFE' },
};

interface CollisionAnalysisViewProps {
  token: string | null;
}

const CollisionAnalysisView: React.FC<CollisionAnalysisViewProps> = ({ token }) => {
  /* ── state ── */
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CollisionAnalysisResponse | null>(null);
  const [dataset, setDataset] = useState<CelestialObject[]>([]);
  const [showDocs, setShowDocs] = useState(false);

  /* ── fetch available datasets ── */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('http://localhost:8000/api/dataset/list', {
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
        });
        if (!res.ok) throw new Error();
        const data: DatasetListResponse = await res.json();
        setFiles(data.datasets);
        if (data.datasets.length > 0) setSelectedFile(data.datasets[0]);
      } catch {
        setError('Unable to load dataset list.');
      }
    })();
  }, []);

  /* ── run analysis ── */
  const handleRun = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setDataset([]);

    try {
      // Load dataset for visualisation
      const dsRes = await fetch(`http://localhost:8000/api/dataset/load/${selectedFile}`);
      if (!dsRes.ok) throw new Error('Failed to load dataset');
      const dsData: CelestialObject[] = await dsRes.json();
      setDataset(dsData);

      // Run collision analysis
      const res = await fetch('http://localhost:8000/api/collision-analysis/run', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ dataset: selectedFile }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.detail ?? 'Analysis failed');
      }
      const data: CollisionAnalysisResponse = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  /* ── plotly traces ── */
  const plotData = useMemo(() => {
    if (dataset.length === 0) return [];

    const typeColors: Record<string, string> = {
      Satellite: '#00E5FF',
      'Space Debris': '#FF9800',
      Asteroid: '#B388FF',
      Star: '#FFFFFF',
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

    const traces: any[] = Object.keys(typeColors).map(type => {
      const pts = dataset.filter(d => d.type === type);
      return {
        x: pts.map(p => p.x),
        y: pts.map(p => p.y),
        hovertext: pts.map(p => `${p.name} (${p.type})<br>x: ${p.x}  y: ${p.y}`),
        hoverinfo: 'text',
        mode: 'markers',
        type: 'scatter',
        name: type,
        marker: { color: typeColors[type], symbol: typeSymbols[type], size: typeSizes[type], opacity: 0.7 },
      };
    });

    if (result) {
      const { object1: a, object2: b, distance } = result;
      // Connection line
      traces.push({
        x: [a.x, b.x],
        y: [a.y, b.y],
        mode: 'lines',
        type: 'scatter',
        line: { color: '#ff2255', width: 2, dash: 'dot' },
        name: 'Collision Vector',
        hoverinfo: 'skip',
        showlegend: true,
      });
      // Highlighted markers
      traces.push({
        x: [a.x, b.x],
        y: [a.y, b.y],
        hovertext: [
          `${a.name} (${a.type})<br>x: ${a.x}  y: ${a.y}<br>Distance: ${distance}`,
          `${b.name} (${b.type})<br>x: ${b.x}  y: ${b.y}<br>Distance: ${distance}`,
        ],
        hoverinfo: 'text',
        mode: 'markers',
        type: 'scatter',
        name: 'Collision Risk Pair',
        marker: {
          color: 'rgba(255, 34, 85, 0.6)',
          size: 18,
          line: { color: '#ff2255', width: 2 },
          symbol: 'circle',
        },
        showlegend: true,
      });
      // Distance label as a separate text-only trace (plain text, no HTML)
      traces.push({
        x: [(a.x + b.x) / 2],
        y: [(a.y + b.y) / 2],
        text: [`d = ${distance}`],
        mode: 'text',
        type: 'scatter',
        textfont: { color: '#ff2255', size: 11, family: 'monospace' },
        showlegend: false,
        hoverinfo: 'skip',
      });
    }

    return traces;
  }, [dataset, result]);

  const risk = result ? riskMeta[result.risk_level] : null;

  /* ── render ── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10"
    >
      {/* Error banner */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertTriangle size={20} />
          <span className="font-mono text-sm">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT COLUMN ── */}
        <div className="space-y-6 col-span-1">
          {/* Dataset Selection & Run */}
          <GlassPanel className="p-6 border-t-2 border-space-cyan">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <Crosshair className="text-space-cyan" />
              <h2 className="text-xl font-space font-bold">Collision Analysis</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">
                  Select Dataset
                </label>
                <div className="relative">
                  <Database className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <select
                    value={selectedFile}
                    onChange={e => setSelectedFile(e.target.value)}
                    disabled={loading || files.length === 0}
                    className="w-full bg-space-blue/50 border border-[rgba(255,255,255,0.1)] rounded px-10 py-3 text-white focus:outline-none focus:border-space-cyan transition-colors font-mono appearance-none"
                  >
                    {files.length === 0 && <option value="">No datasets available</option>}
                    {files.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-500">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"/></svg>
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02, boxShadow: '0 0 15px rgba(0, 229, 255, 0.4)' }}
                whileTap={{ scale: 0.98 }}
                onClick={handleRun}
                disabled={loading || !selectedFile}
                className="w-full relative overflow-hidden group bg-space-blue/80 border border-space-cyan/50 text-space-cyan font-bold py-3 px-4 rounded transition-all uppercase tracking-widest font-mono text-sm disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
              >
                <div className="absolute inset-0 bg-space-cyan/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                {loading ? (
                  <span className="flex items-center gap-2 relative z-10">
                    <Activity className="animate-spin w-4 h-4" />
                    Scanning celestial field…
                  </span>
                ) : (
                  <span className="flex items-center gap-2 relative z-10">
                    <Play size={14} /> Run Collision Analysis
                  </span>
                )}
              </motion.button>
            </div>
          </GlassPanel>

          {/* ── RISK ALERT CARD ── */}
          <AnimatePresence>
            {result && risk && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
              >
                <GlassPanel className={`p-6 border-t-2 ${risk.border}`}>
                  <div className={`flex items-center gap-3 mb-4 ${risk.color}`}>
                    {risk.icon}
                    <h3 className="text-2xl font-space font-bold tracking-wider">{risk.label}</h3>
                  </div>
                  <div className={`${risk.bg} ${risk.border} border rounded-lg p-4 mb-5`}>
                    <p className="text-3xl font-space font-bold text-white text-center">{result.distance}</p>
                    <p className="text-xs font-mono text-gray-400 text-center mt-1">Euclidean Distance</p>
                  </div>

                  <div className="space-y-3 text-sm font-mono">
                    <div className="bg-black/20 p-3 rounded border border-white/5">
                      <div className="text-gray-500 text-xs mb-1">Object A</div>
                      <div className="text-white">{result.object1.name} <span className="text-gray-400">({result.object1.type})</span></div>
                      <div className="text-gray-500 text-xs">x: {result.object1.x}  y: {result.object1.y}</div>
                    </div>
                    <div className="bg-black/20 p-3 rounded border border-white/5">
                      <div className="text-gray-500 text-xs mb-1">Object B</div>
                      <div className="text-white">{result.object2.name} <span className="text-gray-400">({result.object2.type})</span></div>
                      <div className="text-gray-500 text-xs">x: {result.object2.x}  y: {result.object2.y}</div>
                    </div>
                  </div>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── PERFORMANCE METRICS ── */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.35, delay: 0.1 }}
              >
                <GlassPanel className="p-6 border-t-2 border-space-teal">
                  <div className="flex items-center gap-3 mb-4 border-b border-white/10 pb-4">
                    <Zap className="text-space-teal" />
                    <h3 className="text-xl font-space font-bold">Performance Metrics</h3>
                  </div>
                  <ul className="space-y-3 text-sm font-mono">
                    {[
                      ['Algorithm', result.algorithm],
                      ['Objects Analyzed', result.object_count.toLocaleString()],
                      ['Execution Time', `${result.execution_time}s`],
                      ['Time Complexity', result.time_complexity],
                      ['Space Complexity', result.space_complexity],
                    ].map(([label, value]) => (
                      <li key={label as string} className="flex justify-between items-center bg-black/20 p-2 rounded">
                        <span className="text-gray-500">{label}:</span>
                        <span className="text-white">{value}</span>
                      </li>
                    ))}
                  </ul>
                </GlassPanel>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── ALGORITHM DOCS (expandable) ── */}
          <GlassPanel className="p-6">
            <button
              onClick={() => setShowDocs(prev => !prev)}
              className="w-full flex items-center justify-between text-gray-300 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-3">
                <FileText className="text-space-purple" size={18} />
                <span className="text-sm font-space font-bold uppercase tracking-wider">Algorithm Details</span>
              </div>
              {showDocs ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <AnimatePresence>
              {showDocs && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 pt-4 border-t border-white/10 text-sm text-gray-400 space-y-4">
                    <div>
                      <h4 className="text-space-cyan font-space font-bold mb-1">Closest Pair of Points (Divide & Conquer)</h4>
                      <p>Detect the nearest two celestial objects in a coordinate field by recursively dividing the points into halves, finding the minimum distance in each half, and combining them efficiently across the splitting line.</p>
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
                      <h4 className="text-space-cyan font-space font-bold mb-1">Application</h4>
                      <p>Space collision-risk detection optimized for large datasets and orbital proximity analysis.</p>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </GlassPanel>
        </div>

        {/* ── RIGHT COLUMN — VISUALIZATION ── */}
        <div className="col-span-1 lg:col-span-2">
          <GlassPanel className="p-1 flex flex-col h-[calc(100vh-160px)] min-h-[600px] border border-white/10 relative overflow-hidden">
            <div className="absolute top-4 left-4 z-10 bg-space-black/80 backdrop-blur border border-white/10 px-3 py-1.5 rounded flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-space-cyan" />
              <span className="text-xs font-mono uppercase tracking-widest text-gray-300">Collision Detection Field</span>
            </div>

            <div className="flex-grow w-full h-full bg-[#05050A] rounded-lg">
              {dataset.length > 0 ? (
                <Plot
                  data={plotData}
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
                    legend: {
                      font: { color: '#fff', family: 'monospace', size: 10 },
                      bgcolor: 'rgba(11,12,16,0.7)',
                      bordercolor: 'rgba(255,255,255,0.1)',
                      borderwidth: 1,
                      x: 1, y: 1, xanchor: 'right', yanchor: 'top',
                    },
                    hovermode: 'closest',
                    dragmode: 'pan',
                  }}
                  useResizeHandler
                  style={{ width: '100%', height: '100%' }}
                  config={{
                    displayModeBar: true,
                    responsive: true,
                    scrollZoom: true,
                    displaylogo: false,
                    modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center flex-col text-gray-600">
                  {loading ? (
                    <>
                      <div className="w-16 h-16 border border-gray-700 border-t-space-cyan rounded-full animate-spin mb-4" />
                      <p className="font-mono text-sm uppercase tracking-widest text-space-cyan animate-pulse">Scanning celestial field…</p>
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-12 h-12 mb-4 opacity-30" />
                      <p className="font-mono text-sm uppercase tracking-widest">Select a dataset and run analysis</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </GlassPanel>
        </div>
      </div>
    </motion.div>
  );
};

export default CollisionAnalysisView;
