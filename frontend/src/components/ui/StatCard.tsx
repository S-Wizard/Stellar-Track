import React from 'react';
import { motion } from 'framer-motion';

interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  delay?: number;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-panel p-5 flex items-center gap-4 rounded-xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-space-cyan/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
      
      <div className="p-3 bg-space-blue/80 rounded-lg border border-space-cyan/20 shadow-[0_0_15px_rgba(0,229,255,0.1)] text-space-cyan">
        {icon}
      </div>
      
      <div>
        <h3 className="text-sm font-mono text-gray-400 tracking-wider uppercase mb-1">{title}</h3>
        <p className="text-3xl font-space font-bold text-space-white">{value}</p>
      </div>
    </motion.div>
  );
};

export default StatCard;
