import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, Lock, Mail, User, Eye, EyeOff, ArrowRight,
  Fingerprint, ShieldCheck, Zap, AlertTriangle, Building2
} from 'lucide-react';

export default function Login({ onLogin }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', organization: '' });
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (isSignUp && !form.name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    // Simulate auth delay
    setTimeout(() => {
      onLogin({
        name: form.name || form.email.split('@')[0],
        email: form.email,
        organization: form.organization || 'FraudGuard AI',
        role: 'Security Analyst',
        avatar: (form.name || form.email)[0].toUpperCase(),
      });
      setIsLoading(false);
    }, 1500);
  };

  const handleChange = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900/80 via-surface-100 to-accent-900/60" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-primary-500/30 rounded-full blur-[100px] animate-pulse-slow" />
          <div className="absolute bottom-32 right-20 w-96 h-96 bg-accent-500/20 rounded-full blur-[120px] animate-pulse-slow" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-danger-500/15 rounded-full blur-[80px] animate-pulse-slow" />
        </div>

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/25">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">FraudGuard AI</h1>
              <p className="text-[10px] text-white/30 font-medium tracking-[0.2em] uppercase">Conversational Fraud Detection</p>
            </div>
          </div>

          {/* Hero Content */}
          <div className="max-w-lg">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-4xl font-bold text-white leading-tight"
            >
              AI-Powered Protection Against{' '}
              <span className="gradient-text">Conversational Fraud</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-white/40 mt-4 text-sm leading-relaxed"
            >
              Detect social engineering scams, OTP fraud, bank impersonation, and phishing attacks in real-time using advanced NLP analysis and automated AI investigation.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap gap-3 mt-8"
            >
              {[
                { icon: Zap, text: 'Real-time NLP Analysis' },
                { icon: Fingerprint, text: 'Pattern Detection' },
                { icon: ShieldCheck, text: 'AI Fraud Investigator' },
                { icon: AlertTriangle, text: 'Smart Alerts' },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10">
                  <item.icon className="w-3.5 h-3.5 text-primary-400" />
                  <span className="text-xs text-white/50">{item.text}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex gap-8"
          >
            {[
              { value: '12,847', label: 'Conversations Analyzed' },
              { value: '99.2%', label: 'Detection Accuracy' },
              { value: '<200ms', label: 'Response Time' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="text-xs text-white/30 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold gradient-text">FraudGuard AI</h1>
              <p className="text-[9px] text-white/30 font-medium tracking-widest uppercase">Fraud Detection Platform</p>
            </div>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h2>
            <p className="text-sm text-white/40 mt-1">
              {isSignUp
                ? 'Set up your FraudGuard AI security analyst account'
                : 'Sign in to your FraudGuard AI dashboard'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {isSignUp && (
                <motion.div
                  key="name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs font-medium text-white/40 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input
                      type="text"
                      value={form.name}
                      onChange={handleChange('name')}
                      placeholder="John Doe"
                      className="glass-input w-full !pl-11"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-xs font-medium text-white/40 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="analyst@yourbank.com"
                  className="glass-input w-full !pl-11"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-white/40 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="••••••••"
                  className="glass-input w-full !pl-11 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/20 hover:text-white/50 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {isSignUp && (
                <motion.div
                  key="org-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs font-medium text-white/40 mb-1.5">Organization (optional)</label>
                  <div className="relative">
                    <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                    <input
                      type="text"
                      value={form.organization}
                      onChange={handleChange('organization')}
                      placeholder="Your Bank / Company"
                      className="glass-input w-full !pl-11"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="flex items-center gap-2 p-3 rounded-xl bg-danger-500/10 border border-danger-500/20"
                >
                  <AlertTriangle className="w-4 h-4 text-danger-400 flex-shrink-0" />
                  <span className="text-xs text-danger-400">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {!isSignUp && (
              <div className="flex justify-end">
                <button type="button" className="text-xs text-primary-400/70 hover:text-primary-400 transition-colors">
                  Forgot password?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full glass-button !py-3.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {isSignUp ? 'Creating Account...' : 'Signing In...'}
                </>
              ) : (
                <>
                  {isSignUp ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-xs text-white/20">or</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Demo Login */}
          <button
            onClick={() => {
              setIsLoading(true);
              setTimeout(() => {
                onLogin({
                  name: 'Demo Analyst',
                  email: 'demo@fraudguard.ai',
                  organization: 'FraudGuard AI',
                  role: 'Security Analyst',
                  avatar: 'D',
                });
                setIsLoading(false);
              }, 800);
            }}
            disabled={isLoading}
            className="w-full glass-button-ghost !py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <Fingerprint className="w-4 h-4 text-accent-400" />
            Continue with Demo Account
          </button>

          {/* Toggle */}
          <p className="text-center text-sm text-white/30 mt-6">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
              className="text-primary-400 hover:text-primary-300 font-medium transition-colors"
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </p>

          {/* Footer */}
          <div className="mt-10 pt-6 border-t border-white/5 text-center">
            <p className="text-[11px] text-white/15">
              Protected by enterprise-grade encryption. Designed for banks, payment platforms, and messaging apps.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
