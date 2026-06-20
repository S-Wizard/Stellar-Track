import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, Shield, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react';
import GlassPanel from '../layout/GlassPanel';
import type { AuthResponse, User } from '../../types';

interface LoginPageProps {
  onLogin: (token: string, user: User) => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('password', password);

        const res = await fetch('http://localhost:8000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData,
        });
        
        if (!res.ok) throw new Error('Invalid credentials');
        
        const data: AuthResponse = await res.json();
        
        const meRes = await fetch('http://localhost:8000/api/auth/me', {
          headers: { Authorization: `Bearer ${data.access_token}` }
        });
        
        if (!meRes.ok) throw new Error('Failed to fetch user data');
        const user: User = await meRes.json();
        
        onLogin(data.access_token, user);
      } else {
        const res = await fetch('http://localhost:8000/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password }),
        });
        
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.detail ?? 'Registration failed');
        }
        
        setIsLogin(true);
        setError('Registration successful! Please login.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative z-20">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-6"
      >
        <GlassPanel className="p-8 border-t-2 border-space-cyan shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-space-blue via-space-cyan to-space-purple" />
          
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 rounded-full bg-space-blue/50 flex items-center justify-center border border-space-cyan/30">
              <Rocket className="text-space-cyan w-8 h-8" />
            </div>
          </div>
          
          <h2 className="text-2xl font-space font-bold text-center mb-6">
            Stellar<span className="text-space-cyan">Track</span>
          </h2>
          
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={`mb-4 p-3 rounded text-sm flex items-center gap-2 ${
                  error.includes('successful') 
                    ? 'bg-space-teal/10 text-space-teal border border-space-teal/30' 
                    : 'bg-red-500/10 text-red-400 border border-red-500/30'
                }`}
              >
                <AlertCircle size={16} />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-gray-400 mb-1 uppercase tracking-wider">Username</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded pl-10 pr-4 py-2 text-white focus:border-space-cyan focus:outline-none transition-colors font-mono"
                  required
                />
              </div>
            </div>
            
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <label className="block text-xs font-mono text-gray-400 mb-1 uppercase tracking-wider">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-black/30 border border-white/10 rounded pl-10 pr-4 py-2 text-white focus:border-space-cyan focus:outline-none transition-colors font-mono"
                    required
                  />
                </div>
              </motion.div>
            )}
            
            <div>
              <label className="block text-xs font-mono text-gray-400 mb-1 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded pl-10 pr-4 py-2 text-white focus:border-space-cyan focus:outline-none transition-colors font-mono"
                  required
                />
              </div>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-space-cyan/20 hover:bg-space-cyan/30 text-space-cyan border border-space-cyan/50 rounded py-2 font-bold font-space uppercase tracking-widest transition-all disabled:opacity-50 flex justify-center"
            >
              {loading ? <Shield className="animate-pulse" /> : (isLogin ? 'Authenticate' : 'Initialize Protocol')}
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="text-xs font-mono text-gray-500 hover:text-white transition-colors uppercase tracking-wider"
            >
              {isLogin ? 'Establish new credentials' : 'Use existing credentials'}
            </button>
          </div>
        </GlassPanel>
      </motion.div>
    </div>
  );
};

export default LoginPage;
