import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../context/AppContext';
import { Eye, EyeOff, FileText, Lock, Mail, User } from 'lucide-react';
import { AppLoader } from '../components/AppLoader';

type Mode = 'login' | 'signup';

export function LoginPage() {
  const { login, signup } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mode === 'login') {
      const result = await login(email, password);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message);
      }
    } else {
      if (!username.trim()) { setError('Username is required'); setLoading(false); return; }
      if (!email.trim()) { setError('Email is required'); setLoading(false); return; }
      if (password.length < 6) { setError('Password must be at least 6 characters'); setLoading(false); return; }
      const result = await signup(username, email, password);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message);
      }
    }
    setLoading(false);
  };

  const switchMode = () => {
    setMode(m => m === 'login' ? 'signup' : 'login');
    setError('');
    setUsername('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a9f 40%, #1a4a7a 70%, #0f2d4f 100%)' }}>
      {/* Decorative circles */}
      <div className="absolute top-[-80px] left-[-80px] w-64 h-64 rounded-full opacity-20"
        style={{ background: 'radial-gradient(circle, #60b4ff, transparent)' }} />
      <div className="absolute bottom-[-100px] right-[-60px] w-80 h-80 rounded-full opacity-15"
        style={{ background: 'radial-gradient(circle, #a78bfa, transparent)' }} />
      <div className="absolute top-1/2 left-[10%] w-32 h-32 rounded-full opacity-10"
        style={{ background: 'radial-gradient(circle, #34d399, transparent)' }} />

      <div className="w-full max-w-md mx-4 z-10">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.3)' }}>
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl text-white" style={{ fontWeight: 700 }}>PRS System</h1>
          <p className="text-blue-200 mt-1 text-sm">Purchase Request & Order Management</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl p-8"
          style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 25px 50px rgba(0,0,0,0.3)' }}>
          <h2 className="text-xl text-white mb-6" style={{ fontWeight: 600 }}>
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-blue-100 text-sm mb-1.5" style={{ fontWeight: 500 }}>Username</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300" />
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Your username"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-blue-300 outline-none text-sm"
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-blue-100 text-sm mb-1.5" style={{ fontWeight: 500 }}>Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-white placeholder-blue-300 outline-none text-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-blue-100 text-sm mb-1.5" style={{ fontWeight: 500 }}>Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl text-white placeholder-blue-300 outline-none text-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)' }}
                />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300 hover:text-white transition-colors">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg px-4 py-3 text-sm"
                style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-white text-sm transition-all duration-200 mt-2 inline-flex items-center justify-center gap-2"
              style={{
                fontWeight: 600,
                background: loading ? 'rgba(59,130,246,0.5)' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                boxShadow: '0 4px 15px rgba(59,130,246,0.4)',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}>
              {loading ? (
                <>
                  <AppLoader size="sm" />
                  <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                </>
              ) : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-blue-200 text-sm">
              {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button onClick={switchMode}
              className="text-blue-300 hover:text-white text-sm transition-colors"
              style={{ fontWeight: 600 }}>
              {mode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
