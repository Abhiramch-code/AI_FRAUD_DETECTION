import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  MessageSquareWarning,
  Bot,
  LayoutDashboard,
  Bell,
  BookOpen,
  ArrowRightLeft,
  Mail,
  ChevronLeft,
  ChevronRight,
  Activity,
  Zap,
  LogOut,
  User,
  ChevronDown,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/emails', icon: Mail, label: 'Email Scanner' },
  { to: '/analyzer', icon: MessageSquareWarning, label: 'Analyzer' },
  { to: '/investigator', icon: Bot, label: 'AI Investigator' },
  { to: '/alerts', icon: Bell, label: 'Fraud Alerts' },
  { to: '/knowledge', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/transactions', icon: ArrowRightLeft, label: 'Transactions' },
];

export default function Layout({ children, user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 260 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="relative flex flex-col border-r border-white/5 bg-surface-100/80 backdrop-blur-xl z-20"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 shadow-lg shadow-primary-500/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                <h1 className="text-lg font-bold gradient-text">FraudGuard</h1>
                <p className="text-[10px] text-white/30 font-medium tracking-widest uppercase">AI Platform</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-500/15 text-primary-400 border border-primary-500/20'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: 'auto' }}
                    exit={{ opacity: 0, width: 0 }}
                    className="text-sm font-medium whitespace-nowrap overflow-hidden"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
          ))}
        </nav>

        {/* Status Bar */}
        <div className="px-3 py-4 border-t border-white/5">
          <div className={`flex items-center gap-2 ${collapsed ? 'justify-center' : ''}`}>
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-safe-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-safe-400 animate-pulse" />
            </div>
            {!collapsed && (
              <span className="text-xs text-white/30">Engine Active</span>
            )}
          </div>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-surface-200 border border-white/10 flex items-center justify-center text-white/40 hover:text-white/80 hover:bg-surface-300 transition-all z-30"
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-6 py-3 border-b border-white/5 bg-surface-50/80 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <Zap className="w-4 h-4 text-primary-400" />
            <span className="text-sm text-white/40">
              {navItems.find(n => n.to === location.pathname)?.label || 'FraudGuard AI'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-safe-500/10 border border-safe-500/20">
              <div className="w-2 h-2 rounded-full bg-safe-400 animate-pulse" />
              <span className="text-xs font-medium text-safe-400">Real-time Protection</span>
            </div>
            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-white/5 transition-all border border-transparent hover:border-white/10"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold text-white">
                  {user?.avatar || 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-medium text-white/80 leading-tight">{user?.name || 'User'}</div>
                  <div className="text-[10px] text-white/30 leading-tight">{user?.role || 'Analyst'}</div>
                </div>
                <ChevronDown className="w-3 h-3 text-white/30" />
              </button>
              <AnimatePresence>
                {showUserMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 5, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-64 z-50 glass-card p-2 shadow-xl shadow-black/30"
                    >
                      <div className="px-3 py-3 border-b border-white/5 mb-1">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-sm font-bold text-white">
                            {user?.avatar || 'U'}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white/90">{user?.name}</div>
                            <div className="text-[11px] text-white/30">{user?.email}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary-500/15 text-primary-400 border border-primary-500/20">{user?.role}</span>
                          <span className="text-[10px] text-white/20">{user?.organization}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setShowUserMenu(false); onLogout(); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-danger-400/80 hover:bg-danger-500/10 hover:text-danger-400 transition-all text-sm"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
