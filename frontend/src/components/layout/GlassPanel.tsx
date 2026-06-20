import React from 'react';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
}

const GlassPanel: React.FC<GlassPanelProps> = ({ children, className = '', hoverEffect = false }) => {
  return (
    <div className={`glass-panel rounded-xl ${hoverEffect ? 'glass-panel-hover' : ''} ${className}`}>
      {children}
    </div>
  );
};

export default GlassPanel;
