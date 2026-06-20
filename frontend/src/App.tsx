import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import type { TabId } from './components/layout/Sidebar';
import SpaceBackground from './components/ui/SpaceBackground';
import MissionOverview from './components/views/MissionOverview';
import DatasetGeneratorView from './components/views/DatasetGeneratorView';
import CollisionAnalysisView from './components/views/CollisionAnalysisView';
import DashboardView from './components/views/DashboardView';
import DatasetManagementView from './components/views/DatasetManagementView';
import ClusteringView from './components/views/ClusteringView';
import ThreatRankingView from './components/views/ThreatRankingView';
import ConstellationView from './components/views/ConstellationView';
import BoundaryMappingView from './components/views/BoundaryMappingView';
import LoginPage from './components/views/LoginPage';
import type { CelestialObject, User } from './types';

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [dataset, setDataset] = useState<CelestialObject[]>([]);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (token) {
      fetch('http://localhost:8000/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        if (!res.ok) throw new Error('Invalid token');
        return res.json();
      })
      .then(data => setUser(data))
      .catch(() => handleLogout());
    }
  }, [token]);

  const handleLogin = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const renderContent = () => {
    if (!token || !user) return null;

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView key="dashboard" user={user} />;
      case 'overview':
        return <MissionOverview key="overview" />;
      case 'generator':
        return <DatasetGeneratorView key="generator" dataset={dataset} setDataset={setDataset} token={token} />;
      case 'management':
        return <DatasetManagementView key="management" user={user} token={token} />;
      case 'clustering':
        return <ClusteringView key="clustering" token={token} />;
      case 'threat':
        return <ThreatRankingView key="threat" token={token} />;
      case 'constellation':
        return <ConstellationView key="constellation" token={token} />;
      case 'collision':
        return <CollisionAnalysisView key="collision" token={token} />;
      case 'boundary':
        return <BoundaryMappingView />;
      default:
        return null;
    }
  };

  if (!token || !user) {
    return (
      <div className="min-h-screen text-space-white font-sans overflow-hidden flex flex-col">
        <SpaceBackground />
        <LoginPage onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-space-white font-sans overflow-hidden flex flex-col">
      <SpaceBackground />
      <Navbar onLogout={handleLogout} user={user} />
      
      <div className="flex flex-1 overflow-hidden relative z-10">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="flex-1 overflow-y-auto p-6 scroll-smooth">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="h-full max-w-7xl mx-auto"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default App;
