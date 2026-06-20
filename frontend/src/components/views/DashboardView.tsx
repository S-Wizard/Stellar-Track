import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User as UserIcon, Activity, Database, Clock, Calendar, ShieldAlert, ShieldCheck } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { User } from '../../types';

interface DatasetMetadata {
  id: number;
  dataset_name: string;
  filename: string;
  record_count: number;
  generation_time: number;
  created_at: string;
}

interface AnalysisRunMetadata {
  id: number;
  algorithm: string;
  dataset_name: string;
  execution_time: number;
  risk_level: string | null;
  created_at: string;
}

interface DashboardStats {
  total_datasets: number;
  total_objects: number;
  total_analyses: number;
  latest_analysis_status: string;
  latest_analysis_time?: string;
  recent_datasets: DatasetMetadata[];
  recent_analyses: AnalysisRunMetadata[];
}

interface DashboardViewProps {
  user: User;
}

const DashboardView: React.FC<DashboardViewProps> = ({ user }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:8000/api/dashboard/stats', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.4 }}
      className="max-w-[1600px] mx-auto pb-10"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-space font-bold text-white mb-2">
          Welcome back, <span className="text-space-cyan">{user.username}</span>
        </h1>
        <p className="text-gray-400 font-mono">
          Mission Control Dashboard - {stats?.latest_analysis_status || 'System Nominal'}
          {stats?.latest_analysis_time && ` (Last Run: ${new Date(stats.latest_analysis_time).toLocaleString()})`}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <GlassPanel className="p-6 border-l-4 border-space-cyan flex items-center gap-4">
          <div className="p-3 bg-space-cyan/10 rounded-lg text-space-cyan">
            <UserIcon size={24} />
          </div>
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">User Profile</div>
            <div className="text-lg font-bold text-white">{user.email}</div>
          </div>
        </GlassPanel>
        
        <GlassPanel className="p-6 border-l-4 border-space-purple flex items-center gap-4">
          <div className="p-3 bg-space-purple/10 rounded-lg text-space-purple">
            <Calendar size={24} />
          </div>
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Member Since</div>
            <div className="text-lg font-bold text-white">{new Date(user.created_at).toLocaleDateString()}</div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-6 border-l-4 border-space-teal flex items-center gap-4">
          <div className="p-3 bg-space-teal/10 rounded-lg text-space-teal">
            <Clock size={24} />
          </div>
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Last Login</div>
            <div className="text-lg font-bold text-white">
              {user.last_login ? new Date(user.last_login).toLocaleString() : 'Just now'}
            </div>
          </div>
        </GlassPanel>

        <GlassPanel className="p-6 border-l-4 border-orange-500 flex items-center gap-4">
          <div className="p-3 bg-orange-500/10 rounded-lg text-orange-400">
            <Activity size={24} />
          </div>
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Status</div>
            <div className="text-lg font-bold text-white">Active</div>
          </div>
        </GlassPanel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Datasets Panel */}
        <GlassPanel className="p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <Database className="text-space-cyan" />
              <h2 className="text-xl font-space font-bold">Recent Datasets</h2>
            </div>
            <div className="text-sm font-mono text-gray-400">
              Total: {stats?.total_datasets || 0}
            </div>
          </div>
          
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center items-center h-full text-space-cyan py-10">
                <Activity className="animate-spin" size={32} />
              </div>
            ) : stats?.recent_datasets && stats.recent_datasets.length > 0 ? (
              <div className="space-y-3">
                {stats.recent_datasets.map((ds) => (
                  <div key={ds.id} className="flex justify-between items-center p-3 bg-white/5 rounded border border-white/5 hover:bg-white/10 transition-colors">
                    <div>
                      <p className="text-white font-mono text-sm">{ds.dataset_name}</p>
                      <p className="text-gray-500 text-xs font-mono">{new Date(ds.created_at).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-space-cyan font-mono text-sm">{ds.record_count.toLocaleString()} objects</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                <Database className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-mono text-sm">Navigate to Dataset Management to view your data.</p>
              </div>
            )}
          </div>
        </GlassPanel>

        {/* Recent Analysis Runs Panel */}
        <GlassPanel className="p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <Activity className="text-space-purple" />
              <h2 className="text-xl font-space font-bold">Recent Analysis Runs</h2>
            </div>
            <div className="text-sm font-mono text-gray-400">
              Total: {stats?.total_analyses || 0}
            </div>
          </div>
          
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center items-center h-full text-space-purple py-10">
                <Activity className="animate-spin" size={32} />
              </div>
            ) : stats?.recent_analyses && stats.recent_analyses.length > 0 ? (
              <div className="space-y-3">
                {stats.recent_analyses.map((run) => (
                  <div key={run.id} className="flex justify-between items-center p-3 bg-white/5 rounded border border-white/5 hover:bg-white/10 transition-colors">
                    <div>
                      <p className="text-white font-mono text-sm flex items-center gap-2">
                        {run.algorithm} 
                        {run.risk_level === 'Critical' ? <ShieldAlert size={14} className="text-red-500" /> : <ShieldCheck size={14} className="text-green-500" />}
                      </p>
                      <p className="text-gray-500 text-xs font-mono">{run.dataset_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-400 font-mono text-xs">{new Date(run.created_at).toLocaleString()}</p>
                      <p className="text-space-purple font-mono text-xs">{(run.execution_time * 1000).toFixed(2)} ms</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                <Activity className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-mono text-sm">Run an analysis in the Collision Analysis tab.</p>
              </div>
            )}
          </div>
        </GlassPanel>
      </div>
    </motion.div>
  );
};

export default DashboardView;
