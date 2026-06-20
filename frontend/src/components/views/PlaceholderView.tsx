import React from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';

interface PlaceholderViewProps {
  title: string;
  phase: number;
}

const PlaceholderView: React.FC<PlaceholderViewProps> = ({ title, phase }) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
      className="h-full flex items-center justify-center min-h-[60vh]"
    >
      <GlassPanel className="p-12 text-center max-w-md w-full relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-space-purple/20 blur-3xl rounded-full pointer-events-none"></div>
        <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-space-cyan/10 blur-3xl rounded-full pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-space-blue flex items-center justify-center border border-[rgba(255,255,255,0.1)] mb-6 shadow-lg shadow-black/50">
            <Lock className="text-gray-500 w-8 h-8" />
          </div>
          
          <h2 className="text-2xl font-space font-bold mb-2 text-space-white">{title}</h2>
          <div className="inline-block px-3 py-1 bg-space-cyan/10 border border-space-cyan/20 rounded text-space-cyan font-mono text-xs tracking-widest uppercase mt-4 mb-6">
            Coming in Phase {phase}
          </div>
          <p className="text-gray-400 text-sm">
            This module is currently locked. It will be implemented in a future update as part of the progressive system rollout.
          </p>
        </div>
      </GlassPanel>
    </motion.div>
  );
};

export default PlaceholderView;
