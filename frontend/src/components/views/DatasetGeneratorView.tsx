import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Database, Activity, Map, RefreshCw, FileText, Download, CheckCircle, AlertTriangle } from 'lucide-react';
import type { CelestialObject, GenerateResponse, DatasetListResponse } from '../../types';
import GlassPanel from '../layout/GlassPanel';
import CelestialMap from '../CelestialMap';

interface DatasetGeneratorViewProps {
  dataset: CelestialObject[];
  setDataset: (data: CelestialObject[]) => void;
  token: string | null;
}

const DatasetGeneratorView: React.FC<DatasetGeneratorViewProps> = ({ dataset, setDataset, token }) => {
  const [size, setSize] = useState<number>(1000);
  const [loading, setLoading] = useState(false);
  const [loadingFile, setLoadingFile] = useState<string | null>(null);
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{ numObjects: number; generationTime: number; fileLocation: string } | null>(null);

  const fetchFiles = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/dataset/list', {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (!res.ok) throw new Error('Failed to fetch datasets');
      const data: DatasetListResponse = await res.json();
      setFiles(data.datasets);
    } catch (err) {
      setError('Unable to load dataset list. Check backend connection.');
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('http://localhost:8000/api/dataset/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ size })
      });
      if (!res.ok) throw new Error('Failed to generate dataset');
      const data: GenerateResponse = await res.json();
      
      setMetrics({
        numObjects: data.count,
        generationTime: data.generation_time,
        fileLocation: data.filename
      });
      fetchFiles(); // Refresh the file list

      // Automatically load the generated dataset so the preview and map populate
      const loadRes = await fetch(`http://localhost:8000/api/dataset/load/${data.filename}`);
      if (!loadRes.ok) throw new Error('Generated but failed to load dataset');
      const loadedData: CelestialObject[] = await loadRes.json();
      setDataset(loadedData);

      setSuccess(`Generated and loaded ${data.filename} (${loadedData.length} objects)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleLoad = async (filename: string) => {
    setLoadingFile(filename);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`http://localhost:8000/api/dataset/load/${filename}`);
      if (!res.ok) throw new Error('Failed to load dataset');
      const data: CelestialObject[] = await res.json();
      
      if (!data || data.length === 0) {
        throw new Error('Dataset is empty');
      }
      
      setDataset(data);
      setSuccess(`Loaded ${filename} (${data.length} objects)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoadingFile(null);
    }
  };

  const getTypeCount = (type: string) => dataset.filter(d => d.type === type).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6 max-w-[1600px] mx-auto pb-10"
    >
      {/* Notifications */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertTriangle size={20} />
          <span className="font-mono text-sm">{error}</span>
        </div>
      )}
      {success && (
        <div className="bg-space-teal/10 border border-space-teal/50 text-space-teal p-4 rounded-lg flex items-center gap-3">
          <CheckCircle size={20} />
          <span className="font-mono text-sm">{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Generator Controls */}
        <div className="space-y-6 col-span-1">
          <GlassPanel className="p-6 border-t-2 border-space-cyan">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <Settings className="text-space-cyan" />
              <h2 className="text-xl font-space font-bold">Generator Configuration</h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-2 uppercase tracking-wider">
                  Dataset Size Allocation
                </label>
                <div className="relative">
                  <Database className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <select 
                    value={size}
                    onChange={(e) => setSize(Number(e.target.value))}
                    className="w-full bg-space-blue/50 border border-[rgba(255,255,255,0.1)] rounded px-10 py-3 text-white focus:outline-none focus:border-space-cyan transition-colors font-mono appearance-none"
                    disabled={loading}
                  >
                    {[100, 1000, 10000, 50000, 100000].map(s => (
                      <option key={s} value={s}>{s.toLocaleString()} Objects</option>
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
                onClick={handleGenerate}
                disabled={loading}
                className="w-full relative overflow-hidden group bg-space-blue/80 border border-space-cyan/50 text-space-cyan font-bold py-3 px-4 rounded transition-all uppercase tracking-widest font-mono text-sm disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
              >
                <div className="absolute inset-0 bg-space-cyan/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                {loading ? (
                  <span className="flex items-center gap-2 relative z-10">
                    <Activity className="animate-spin w-4 h-4" />
                    Processing...
                  </span>
                ) : (
                  <span className="relative z-10">Initiate Generation</span>
                )}
              </motion.button>
            </div>

            {metrics && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-6 pt-6 border-t border-white/10"
              >
                <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-4">Telemetry Report</h3>
                <ul className="space-y-3 text-sm font-mono">
                  <li className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-gray-500">Object Count:</span> 
                    <span className="text-space-cyan">{metrics.numObjects.toLocaleString()}</span>
                  </li>
                  <li className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-gray-500">Compute Time:</span> 
                    <span className="text-space-white">{metrics.generationTime.toFixed(4)}s</span>
                  </li>
                </ul>
              </motion.div>
            )}
          </GlassPanel>

          {/* Dataset List Panel */}
          <GlassPanel className="p-6 border-t-2 border-space-purple flex flex-col max-h-[400px]">
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <FileText className="text-space-purple" />
                <h2 className="text-xl font-space font-bold">Data Archives</h2>
              </div>
              <button 
                onClick={fetchFiles}
                className="p-2 hover:bg-white/5 rounded transition-colors text-gray-400 hover:text-white"
              >
                <RefreshCw size={16} />
              </button>
            </div>
            
            <div className="overflow-y-auto pr-2 space-y-2 flex-grow">
              {files.length === 0 ? (
                <div className="text-center text-gray-500 font-mono text-sm py-4">No datasets available</div>
              ) : (
                files.map(file => (
                  <div key={file} className="flex items-center justify-between bg-black/20 p-3 rounded border border-white/5 hover:border-space-purple/50 transition-colors">
                    <span className="font-mono text-sm text-gray-300">{file}</span>
                    <button
                      onClick={() => handleLoad(file)}
                      disabled={loadingFile === file}
                      className="px-3 py-1 bg-space-purple/20 text-space-purple hover:bg-space-purple/40 rounded text-xs font-mono tracking-wider transition-colors flex items-center gap-2"
                    >
                      {loadingFile === file ? <Activity size={12} className="animate-spin" /> : <Download size={12} />}
                      Load
                    </button>
                  </div>
                ))
              )}
            </div>
          </GlassPanel>
        </div>

        {/* Preview and Visualization */}
        <div className="col-span-1 lg:col-span-2 space-y-6">
          {/* Dataset Preview */}
          <GlassPanel className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Database className="text-space-teal" />
              <h2 className="text-xl font-space font-bold">Active Dataset Preview</h2>
            </div>
            
            {dataset.length === 0 ? (
              <div className="text-center text-gray-500 font-mono text-sm py-8 border border-dashed border-gray-700 rounded-lg">
                No active dataset loaded
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center text-xs font-mono">
                  <div className="bg-black/30 p-2 rounded border border-white/5">
                    <div className="text-gray-500 mb-1">Total</div>
                    <div className="text-white text-lg">{dataset.length}</div>
                  </div>
                  <div className="bg-black/30 p-2 rounded border border-space-cyan/20">
                    <div className="text-space-cyan mb-1">Satellites</div>
                    <div className="text-white text-lg">{getTypeCount('Satellite')}</div>
                  </div>
                  <div className="bg-black/30 p-2 rounded border border-orange-500/20">
                    <div className="text-orange-400 mb-1">Debris</div>
                    <div className="text-white text-lg">{getTypeCount('Space Debris')}</div>
                  </div>
                  <div className="bg-black/30 p-2 rounded border border-purple-500/20">
                    <div className="text-purple-400 mb-1">Asteroids</div>
                    <div className="text-white text-lg">{getTypeCount('Asteroid')}</div>
                  </div>
                  <div className="bg-black/30 p-2 rounded border border-white/20">
                    <div className="text-gray-400 mb-1">Stars</div>
                    <div className="text-white text-lg">{getTypeCount('Star')}</div>
                  </div>
                </div>

                <div className="overflow-x-auto border border-white/5 rounded-lg">
                  <table className="w-full text-left text-sm font-mono text-gray-300">
                    <thead className="text-xs uppercase bg-black/40 text-gray-500">
                      <tr>
                        <th className="px-4 py-2">ID</th>
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Type</th>
                        <th className="px-4 py-2">X</th>
                        <th className="px-4 py-2">Y</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {dataset.slice(0, 20).map(obj => (
                        <tr key={obj.id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-2">{obj.id}</td>
                          <td className="px-4 py-2 text-white">{obj.name}</td>
                          <td className="px-4 py-2">
                            <span className={`px-2 py-0.5 rounded text-xs ${
                              obj.type === 'Satellite' ? 'bg-space-cyan/20 text-space-cyan' :
                              obj.type === 'Space Debris' ? 'bg-orange-500/20 text-orange-400' :
                              obj.type === 'Asteroid' ? 'bg-purple-500/20 text-purple-400' :
                              'bg-white/20 text-white'
                            }`}>
                              {obj.type}
                            </span>
                          </td>
                          <td className="px-4 py-2">{obj.x}</td>
                          <td className="px-4 py-2">{obj.y}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {dataset.length > 20 && (
                    <div className="text-center py-2 text-xs text-gray-500 bg-black/20 font-mono">
                      Showing first 20 records of {dataset.length}
                    </div>
                  )}
                </div>
              </div>
            )}
          </GlassPanel>

          {/* Visualization Panel */}
          <GlassPanel className="p-1 flex flex-col h-[500px] border border-white/10 relative overflow-hidden">
            <div className="absolute top-4 left-4 z-10 bg-space-black/80 backdrop-blur border border-white/10 px-3 py-1.5 rounded flex items-center gap-2">
              <Map className="w-4 h-4 text-space-cyan" />
              <span className="text-xs font-mono uppercase tracking-widest text-gray-300">Orbital Map</span>
            </div>
            
            <div className="flex-grow w-full h-full bg-[#05050A] rounded-lg">
              {dataset.length > 0 ? (
                <CelestialMap data={dataset} />
              ) : (
                <div className="h-full flex items-center justify-center flex-col text-gray-600">
                  <div className="w-16 h-16 border border-gray-700 border-t-space-cyan rounded-full animate-spin mb-4 opacity-50"></div>
                  <p className="font-mono text-sm uppercase tracking-widest">Awaiting Simulation Data</p>
                </div>
              )}
            </div>
          </GlassPanel>
        </div>
      </div>
    </motion.div>
  );
};

export default DatasetGeneratorView;
