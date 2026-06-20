import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Globe, Database, Activity, ShieldCheck, RefreshCw } from 'lucide-react';
import StatCard from '../ui/StatCard';
import GlassPanel from '../layout/GlassPanel';

interface DashboardStats {
  total_datasets: number;
  total_objects: number;
  total_analyses: number;
  latest_analysis_status: string;
}

const MissionOverview: React.FC = () => {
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
      className="space-y-8"
    >
      {/* Hero Section */}
      <GlassPanel className="p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(ellipse_at_right,_var(--tw-gradient-stops))] from-space-purple/20 via-transparent to-transparent pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <motion.h2 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="text-4xl md:text-5xl font-space font-bold leading-tight mb-4 text-space-white"
          >
            Space-Themed Spatial Data Analysis & Geometric Optimization
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="text-lg text-gray-400 font-sans max-w-2xl"
          >
            Advanced geometric algorithms for collision detection and constellation boundary analysis. Engineered for mission planners and orbital analysts.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 inline-flex items-center gap-2 px-4 py-2 bg-space-cyan/10 border border-space-cyan/30 rounded text-space-cyan font-mono text-sm tracking-wide"
          >
            <ShieldCheck size={16} />
            <span>{loading ? 'INITIALIZING TELEMETRY...' : 'SYSTEM READY FOR INITIALIZATION'}</span>
          </motion.div>
        </div>
      </GlassPanel>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Objects" 
          value={loading ? <RefreshCw className="animate-spin w-6 h-6" /> : stats?.total_objects.toLocaleString() || "0"} 
          icon={<Globe size={24} />} 
          delay={0.1} 
        />
        <StatCard 
          title="Stored Datasets" 
          value={loading ? <RefreshCw className="animate-spin w-6 h-6" /> : stats?.total_datasets.toLocaleString() || "0"} 
          icon={<Database size={24} />} 
          delay={0.2} 
        />
        <StatCard 
          title="Total Analyses" 
          value={loading ? <RefreshCw className="animate-spin w-6 h-6" /> : stats?.total_analyses.toLocaleString() || "0"} 
          icon={<Activity size={24} />} 
          delay={0.3} 
        />
        <StatCard 
          title="System Status" 
          value={loading ? <RefreshCw className="animate-spin w-6 h-6" /> : (stats?.latest_analysis_status.split(' ')[0] || "Awaiting")} 
          icon={<ShieldCheck size={24} />} 
          delay={0.4} 
        />
      </div>
    </motion.div>
  );
};

export default MissionOverview;
