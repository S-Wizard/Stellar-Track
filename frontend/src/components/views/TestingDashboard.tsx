import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, ShieldX, Play, Activity, AlertCircle } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { TestResult } from '../../types';

const TestingDashboard: React.FC = () => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runTests = async () => {
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const res = await fetch('http://localhost:8000/api/test/all');
      if (!res.ok) throw new Error('Failed to execute test suite');
      const data: TestResult[] = await res.json();
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="max-w-[1200px] mx-auto pb-10 space-y-6"
    >
      {error && (
        <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-lg flex items-center gap-3">
          <AlertCircle size={20} />
          <span className="font-mono text-sm">{error}</span>
        </div>
      )}

      <GlassPanel className="p-6 border-t-2 border-space-cyan">
        <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <Activity className="text-space-cyan" />
            <h2 className="text-xl font-space font-bold">System Test Suite</h2>
          </div>
          <button
            onClick={runTests}
            disabled={loading}
            className="bg-space-cyan/20 hover:bg-space-cyan/30 text-space-cyan px-4 py-2 rounded font-mono text-sm uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {loading ? <Activity size={16} className="animate-spin" /> : <Play size={16} />}
            {loading ? 'Running Tests...' : 'Execute All Tests'}
          </button>
        </div>

        {results.length === 0 && !loading ? (
          <div className="text-center py-10 text-gray-500 font-mono text-sm border border-dashed border-white/10 rounded">
            Click "Execute All Tests" to validate system integrity.
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((result, idx) => (
              <div
                key={idx}
                className={`p-4 rounded border flex items-center justify-between ${
                  result.status === 'PASS' 
                    ? 'bg-space-teal/10 border-space-teal/30' 
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div>
                  <h3 className="font-space font-bold text-white tracking-wide">{result.feature}</h3>
                  <p className="text-xs font-mono text-gray-400 mt-1">{result.result}</p>
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 rounded font-mono text-sm tracking-widest ${
                  result.status === 'PASS' ? 'text-space-teal bg-space-teal/20' : 'text-red-400 bg-red-500/20'
                }`}>
                  {result.status === 'PASS' ? <ShieldCheck size={16} /> : <ShieldX size={16} />}
                  {result.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </motion.div>
  );
};

export default TestingDashboard;
