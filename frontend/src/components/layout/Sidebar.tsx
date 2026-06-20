import React from 'react';
import { LayoutDashboard, Database, Crosshair, Map, ActivitySquare, Box, ShieldAlert, Network } from 'lucide-react';
import { motion } from 'framer-motion';

export type TabId = 'dashboard' | 'overview' | 'generator' | 'management' | 'collision' | 'boundary' | 'threat' | 'clustering' | 'constellation';

interface SidebarProps {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const tabs: { id: TabId; label: string; icon: React.ReactNode; active: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} />, active: true },
    { id: 'overview', label: 'Mission Overview', icon: <Box size={20} />, active: true },
    { id: 'generator', label: 'Dataset Generator', icon: <Database size={20} />, active: true },
    { id: 'management', label: 'Dataset Management', icon: <ActivitySquare size={20} />, active: true },
    { id: 'collision', label: 'Collision Detection', icon: <Crosshair size={20} />, active: true },
    { id: 'boundary', label: 'Boundary Mapping', icon: <Map size={20} />, active: true },
    { id: 'threat', label: 'Threat Ranking System', icon: <ShieldAlert size={20} />, active: true },
    { id: 'clustering', label: 'Region Clustering', icon: <Box size={20} />, active: true },
    { id: 'constellation', label: 'Constellation Analyzer', icon: <Network size={20} />, active: true },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-[rgba(255,255,255,0.05)] flex flex-col h-[calc(100vh-73px)]">
      <div className="p-4 flex-grow space-y-2">
        <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-4 px-3">Navigation Modules</div>
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 relative ${
                isSelected 
                  ? 'text-space-cyan bg-space-cyan/10' 
                  : 'text-gray-400 hover:text-gray-200 hover:bg-space-blue/50'
              }`}
            >
              {isSelected && (
                <motion.div 
                  layoutId="activeTabIndicator"
                  className="absolute left-0 top-0 bottom-0 w-1 bg-space-cyan rounded-r"
                />
              )}
              <span className={`${isSelected ? 'opacity-100' : 'opacity-70'}`}>
                {tab.icon}
              </span>
              <span className="font-space tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div className="p-4 border-t border-[rgba(255,255,255,0.05)] text-xs text-center text-gray-600 font-mono">
        v2.0.0-alpha
      </div>
    </aside>
  );
};

export default Sidebar;
