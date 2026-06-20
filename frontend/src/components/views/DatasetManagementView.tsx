import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, AlertCircle, FileText, Search, Trash2, Eye, RefreshCw, X, Calendar, Hash, Clock } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { User, CelestialObject } from '../../types';

interface DatasetMetadata {
  id: number;
  dataset_name: string;
  filename: string;
  record_count: number;
  generation_time: number;
  created_at: string;
}

interface DatasetManagementViewProps {
  user: User;
  token: string;
}

const DatasetManagementView: React.FC<DatasetManagementViewProps> = ({ token }) => {
  const [datasets, setDatasets] = useState<DatasetMetadata[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Preview Modal State
  const [previewData, setPreviewData] = useState<CelestialObject[] | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  const fetchDatasets = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:8000/api/dataset/metadata/list', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to fetch datasets');
      const data = await res.json();
      setDatasets(data.datasets || []);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const handleDelete = async (filename: string) => {
    if (!window.confirm(`Are you sure you want to delete ${filename}? This action cannot be undone.`)) return;
    
    try {
      const res = await fetch(`http://localhost:8000/api/dataset/${filename}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to delete dataset');
      
      // Remove from state
      setDatasets(prev => prev.filter(d => d.filename !== filename));
    } catch (err: any) {
      setError(err.message || 'Failed to delete dataset');
    }
  };

  const handleView = async (filename: string) => {
    setPreviewFile(filename);
    setPreviewLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/dataset/load/${filename}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to load dataset preview');
      const data: CelestialObject[] = await res.json();
      setPreviewData(data.slice(0, 10)); // Show top 10
    } catch (err: any) {
      setError(err.message || 'Failed to load preview');
      setPreviewFile(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const filteredDatasets = useMemo(() => {
    return datasets.filter(d => 
      d.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.dataset_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [datasets, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="max-w-[1400px] mx-auto pb-10 space-y-6"
    >
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertCircle size={20} />
          <span className="font-mono text-sm">{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}

      <GlassPanel className="p-6 border-t-2 border-space-purple relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-space-purple/5 to-transparent pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 border-b border-white/10 pb-4 relative z-10 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-space-purple/10 rounded-lg text-space-purple">
              <Database size={24} />
            </div>
            <h2 className="text-xl font-space font-bold tracking-wide">DATASET REPOSITORY</h2>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search datasets..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:border-space-purple focus:ring-1 focus:ring-space-purple outline-none font-mono transition-all"
              />
            </div>
            <button 
              onClick={fetchDatasets}
              disabled={loading}
              className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-space-purple/20 hover:border-space-purple/50 transition-colors text-gray-400 hover:text-space-purple disabled:opacity-50"
              title="Refresh Datasets"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="relative z-10">
          {loading && datasets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-space-purple">
              <RefreshCw size={32} className="animate-spin mb-4" />
              <span className="font-mono text-sm tracking-widest uppercase">Syncing Repository...</span>
            </div>
          ) : filteredDatasets.length === 0 ? (
            <div className="text-center py-20 text-gray-500 font-mono text-sm border border-dashed border-white/10 rounded-lg bg-black/20">
              <FileText className="w-12 h-12 mb-4 mx-auto opacity-20" />
              <p className="uppercase tracking-widest">No datasets found in sector</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-mono text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Identifier / File</th>
                    <th className="py-3 px-4">Parameters</th>
                    <th className="py-3 px-4">Creation Cycle</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm font-mono">
                  {filteredDatasets.map(ds => (
                    <tr key={ds.id} className="hover:bg-white/5 transition-colors group">
                      <td className="py-4 px-4">
                        <div className="font-bold text-white mb-1 tracking-wide">{ds.dataset_name}</div>
                        <div className="text-space-purple/80 text-xs flex items-center gap-1">
                          <FileText size={12} /> {ds.filename}
                        </div>
                      </td>
                      <td className="py-4 px-4 space-y-1">
                        <div className="flex items-center gap-2 text-gray-300">
                          <Hash size={12} className="text-gray-500" />
                          <span>{ds.record_count.toLocaleString()} objects</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500 text-xs">
                          <Clock size={12} />
                          <span>Gen Time: {(ds.generation_time * 1000).toFixed(2)} ms</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-400 flex items-center gap-2">
                        <Calendar size={14} className="text-gray-600" />
                        {new Date(ds.created_at).toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleView(ds.filename)}
                            className="p-2 bg-space-cyan/10 text-space-cyan hover:bg-space-cyan hover:text-black rounded transition-colors"
                            title="Preview Dataset"
                          >
                            <Eye size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(ds.filename)}
                            className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded transition-colors"
                            title="Erase Dataset"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </GlassPanel>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0a0a0f] border border-space-cyan/30 rounded-xl shadow-[0_0_30px_rgba(0,240,255,0.15)] w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/40">
                <div className="flex items-center gap-3">
                  <Eye className="text-space-cyan" />
                  <div>
                    <h3 className="font-space font-bold text-white tracking-widest text-sm uppercase">Data Telemetry Preview</h3>
                    <p className="text-xs font-mono text-gray-500">{previewFile} (Top 10 Records)</p>
                  </div>
                </div>
                <button 
                  onClick={() => { setPreviewFile(null); setPreviewData(null); }}
                  className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-auto flex-1 custom-scrollbar">
                {previewLoading ? (
                  <div className="flex justify-center py-10">
                    <RefreshCw className="animate-spin text-space-cyan" size={32} />
                  </div>
                ) : previewData ? (
                  <table className="w-full text-left border-collapse font-mono text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-space-cyan">
                        <th className="py-2 px-3">ID</th>
                        <th className="py-2 px-3">Designation</th>
                        <th className="py-2 px-3">Classification</th>
                        <th className="py-2 px-3">X Coordinate</th>
                        <th className="py-2 px-3">Y Coordinate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {previewData.map(obj => (
                        <tr key={obj.id} className="hover:bg-white/5 transition-colors text-gray-300">
                          <td className="py-3 px-3 text-gray-500">{obj.id}</td>
                          <td className="py-3 px-3 font-bold">{obj.name}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              obj.type === 'Star' ? 'bg-yellow-500/20 text-yellow-400' :
                              obj.type === 'Asteroid' ? 'bg-orange-500/20 text-orange-400' :
                              obj.type === 'Satellite' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>
                              {obj.type}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-gray-400">{obj.x}</td>
                          <td className="py-3 px-3 text-gray-400">{obj.y}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center text-red-400 font-mono py-10">Failed to load preview data.</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};

export default DatasetManagementView;
