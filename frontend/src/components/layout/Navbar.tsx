import React from 'react';
import { Rocket, LogOut, User as UserIcon } from 'lucide-react';
import type { User } from '../../types';

interface NavbarProps {
  onLogout?: () => void;
  user?: User | null;
}

const Navbar: React.FC<NavbarProps> = ({ onLogout, user }) => {
  return (
    <nav className="glass-panel border-b border-[rgba(255,255,255,0.05)] px-6 py-4 flex items-center justify-between sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="bg-space-cyan/20 p-2 rounded-lg border border-space-cyan/30">
          <Rocket className="text-space-cyan h-6 w-6" />
        </div>
        <div>
          <h1 className="font-space font-bold text-xl tracking-widest text-space-white uppercase">Stellar<span className="text-space-cyan">Track</span></h1>
          <p className="text-[10px] text-space-teal uppercase tracking-[0.2em] opacity-80 font-mono">Mission Control Center</p>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        {user && (
          <div className="flex items-center gap-2 bg-space-blue/30 px-3 py-1.5 rounded-full border border-white/5">
            <UserIcon className="text-space-cyan h-4 w-4" />
            <span className="text-xs font-mono text-gray-300">{user.username}</span>
          </div>
        )}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-space-blue/50 border border-[rgba(255,255,255,0.1)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-space-teal opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-space-teal"></span>
          </span>
          <span className="text-xs font-mono text-gray-300 uppercase">System Online</span>
        </div>
        {user && onLogout && (
          <button 
            onClick={onLogout}
            className="h-8 w-8 rounded bg-red-500/20 border border-red-500/30 flex items-center justify-center hover:bg-red-500/30 transition-colors"
            title="Logout"
          >
            <LogOut className="text-red-400 h-4 w-4" />
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
