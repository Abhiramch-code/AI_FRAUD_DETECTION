import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, ShieldAlert, ShieldCheck, AlertTriangle, Search,
  RefreshCw, Loader2, Inbox, ExternalLink, ChevronDown,
  ChevronUp, Eye, Filter, Zap, X, User, Calendar, Tag
} from 'lucide-react';
import { analyzeConversation } from '../engine/fraudDetection';
import { initGmailAuth, signInWithGmail, fetchEmails, isGmailConnected, disconnectGmail } from '../engine/gmailService';

const RISK_CONFIG = {
  fraud: { bg: 'bg-danger-500/10', border: 'border-danger-500/20', text: 'text-danger-400', badge: 'bg-danger-500/20 text-danger-400', icon: ShieldAlert, label: 'FRAUD' },
  suspicious: { bg: 'bg-warning-500/10', border: 'border-warning-500/20', text: 'text-warning-400', badge: 'bg-warning-500/20 text-warning-400', icon: AlertTriangle, label: 'SUSPICIOUS' },
  safe: { bg: 'bg-safe-500/10', border: 'border-safe-500/20', text: 'text-safe-400', badge: 'bg-safe-500/20 text-safe-400', icon: ShieldCheck, label: 'SAFE' },
};

function getRiskLevel(score) {
  if (score >= 71) return RISK_CONFIG.fraud;
  if (score >= 31) return RISK_CONFIG.suspicious;
  return RISK_CONFIG.safe;
}

export default function EmailScanner({ onScanComplete, onConnectionChange }) {
  const [connected, setConnected] = useState(() => isGmailConnected());
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [emails, setEmails] = useState([]);
  const [analyzedEmails, setAnalyzedEmails] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all'); // all, fraud, suspicious, safe
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [authReady, setAuthReady] = useState(false);

  // Initialize Google Auth on mount
  useEffect(() => {
    initGmailAuth().then(() => {
      setAuthReady(true);
      const alreadyConnected = isGmailConnected();
      setConnected(alreadyConnected);
      if (onConnectionChange) onConnectionChange(alreadyConnected);
    });
  }, [onConnectionChange]);

  // Connect Gmail
  const handleConnect = async () => {
    try {
      setLoading(true);
      setError(null);
      await signInWithGmail();
      setConnected(true);
      if (onConnectionChange) onConnectionChange(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Disconnect
  const handleDisconnect = () => {
    disconnectGmail();
    setConnected(false);
    setEmails([]);
    setAnalyzedEmails([]);
    if (onConnectionChange) onConnectionChange(false);
    if (onScanComplete) onScanComplete(null);
  };

  // Fetch & Scan emails
  const handleScan = useCallback(async () => {
    try {
      setScanning(true);
      setError(null);
      setScanProgress(0);
      setAnalyzedEmails([]);

      const fetched = await fetchEmails(30, searchQuery);
      setEmails(fetched);

      // Analyze each email with the fraud detection engine
      const analyzed = [];
      for (let i = 0; i < fetched.length; i++) {
        const email = fetched[i];
        const textToAnalyze = `${email.subject}\n${email.body || email.snippet}`;
        const analysis = analyzeConversation(textToAnalyze);
        analyzed.push({
          ...email,
          analysis,
          riskLevel: getRiskLevel(analysis.score),
        });
        setScanProgress(Math.round(((i + 1) / fetched.length) * 100));
      }

      // Sort by risk score descending
      analyzed.sort((a, b) => b.analysis.score - a.analysis.score);
      setAnalyzedEmails(analyzed);

      // Share results with parent (Dashboard)
      if (onScanComplete) {
        const fraudC = analyzed.filter(e => e.analysis.score >= 71).length;
        const suspC = analyzed.filter(e => e.analysis.score >= 31 && e.analysis.score < 71).length;
        const safeC = analyzed.filter(e => e.analysis.score < 31).length;
        onScanComplete({
          total: analyzed.length,
          fraud: fraudC,
          suspicious: suspC,
          safe: safeC,
          emails: analyzed,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  }, [searchQuery]);

  // Stats
  const fraudCount = analyzedEmails.filter((e) => e.analysis.score >= 71).length;
  const suspiciousCount = analyzedEmails.filter((e) => e.analysis.score >= 31 && e.analysis.score < 71).length;
  const safeCount = analyzedEmails.filter((e) => e.analysis.score < 31).length;

  // Filtered emails
  const filtered = analyzedEmails.filter((e) => {
    if (filter === 'fraud') return e.analysis.score >= 71;
    if (filter === 'suspicious') return e.analysis.score >= 31 && e.analysis.score < 71;
    if (filter === 'safe') return e.analysis.score < 31;
    return true;
  });

  // Extract sender name from "Name <email>" format
  const parseSender = (from) => {
    const match = from.match(/^(.+?)\s*<(.+)>$/);
    if (match) return { name: match[1].trim().replace(/"/g, ''), email: match[2] };
    return { name: from, email: from };
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Mail className="w-7 h-7 text-primary-400" />
            Email Fraud Scanner
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Connect your Gmail to scan emails for phishing, scams, and fraud patterns
          </p>
        </div>
        {connected && (
          <div className="flex items-center gap-3">
            <button
              onClick={handleScan}
              disabled={scanning}
              className="glass-button text-sm flex items-center gap-2 disabled:opacity-50"
            >
              {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {scanning ? 'Scanning...' : 'Scan Inbox'}
            </button>
            <button
              onClick={handleDisconnect}
              className="px-3 py-2 rounded-xl text-sm text-danger-400/70 hover:text-danger-400 bg-danger-500/5 border border-danger-500/10 hover:border-danger-500/20 transition-all"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-4 border-danger-500/20 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-danger-400" />
              <span className="text-sm text-danger-400">{error}</span>
            </div>
            <button onClick={() => setError(null)}>
              <X className="w-4 h-4 text-white/30 hover:text-white/60" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Not Connected — Connect UI */}
      {!connected && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-12 text-center"
        >
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/20 flex items-center justify-center mx-auto mb-6">
            <Mail className="w-12 h-12 text-primary-400/60" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Connect Your Gmail</h2>
          <p className="text-sm text-white/40 max-w-md mx-auto mb-8">
            Link your Gmail account to scan your inbox for phishing attempts, scam emails, and fraudulent messages using our AI-powered detection engine.
          </p>
          <button
            onClick={handleConnect}
            disabled={loading || !authReady}
            className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-primary-500 to-accent-500 text-white font-semibold text-sm shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            {loading ? 'Connecting...' : 'Connect with Google'}
          </button>
          <p className="text-[11px] text-white/20 mt-4">
            Read-only access • We only scan email content • No emails are stored
          </p>
        </motion.div>
      )}

      {/* Connected — Scanner UI */}
      {connected && (
        <>
          {/* Search Bar */}
          <div className="glass-card p-4 flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                placeholder="Search emails (e.g., 'bank', 'verify account', 'prize winner')..."
                className="glass-input w-full !pl-10 !py-2.5 text-sm"
              />
            </div>
            <button onClick={handleScan} disabled={scanning} className="glass-button !px-5 !py-2.5 text-sm disabled:opacity-50">
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Scan Progress */}
          <AnimatePresence>
            {scanning && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-white/60 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-accent-400" />
                    Scanning emails for fraud patterns...
                  </span>
                  <span className="text-sm font-mono text-accent-400">{scanProgress}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500"
                    animate={{ width: `${scanProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Results Stats */}
          {analyzedEmails.length > 0 && !scanning && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center">
                    <Inbox className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-white">{analyzedEmails.length}</div>
                    <div className="text-[11px] text-white/30">Emails Scanned</div>
                  </div>
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-danger-500/10 border border-danger-500/20 flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5 text-danger-400" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-danger-400">{fraudCount}</div>
                    <div className="text-[11px] text-white/30">Fraud Detected</div>
                  </div>
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning-500/10 border border-warning-500/20 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-warning-400" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-warning-400">{suspiciousCount}</div>
                    <div className="text-[11px] text-white/30">Suspicious</div>
                  </div>
                </div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-safe-500/10 border border-safe-500/20 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-safe-400" />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-safe-400">{safeCount}</div>
                    <div className="text-[11px] text-white/30">Safe</div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Filter Tabs */}
          {analyzedEmails.length > 0 && !scanning && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-white/30" />
              {[
                { key: 'all', label: 'All', count: analyzedEmails.length },
                { key: 'fraud', label: 'Fraud', count: fraudCount, color: 'text-danger-400' },
                { key: 'suspicious', label: 'Suspicious', count: suspiciousCount, color: 'text-warning-400' },
                { key: 'safe', label: 'Safe', count: safeCount, color: 'text-safe-400' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border transition-all ${
                    filter === tab.key
                      ? 'bg-white/10 border-white/20 text-white'
                      : 'bg-white/[0.02] border-white/5 text-white/40 hover:text-white/60 hover:bg-white/5'
                  }`}
                >
                  {tab.label} <span className={tab.color || 'text-white/30'}>({tab.count})</span>
                </button>
              ))}
            </div>
          )}

          {/* Email List */}
          <div className="space-y-3">
            <AnimatePresence>
              {filtered.map((email, idx) => {
                const risk = email.riskLevel;
                const RiskIcon = risk.icon;
                const sender = parseSender(email.from);
                const isExpanded = expandedId === email.id;

                return (
                  <motion.div
                    key={email.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: idx * 0.02 }}
                    className={`glass-card overflow-hidden border ${risk.border}`}
                  >
                    {/* Email Row */}
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : email.id)}
                      className="flex items-center gap-4 p-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
                    >
                      {/* Risk Score */}
                      <div className={`w-12 h-12 rounded-xl ${risk.bg} border ${risk.border} flex flex-col items-center justify-center flex-shrink-0`}>
                        <span className={`text-lg font-bold ${risk.text}`}>{email.analysis.score}</span>
                      </div>

                      {/* Email Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${risk.badge}`}>
                            {risk.label}
                          </span>
                          <span className="text-xs text-white/30 truncate">{sender.name}</span>
                        </div>
                        <h4 className="text-sm font-medium text-white/80 truncate">
                          {email.subject || '(No Subject)'}
                        </h4>
                        <p className="text-xs text-white/30 truncate mt-0.5">{email.snippet}</p>
                      </div>

                      {/* Patterns Count */}
                      {email.analysis.patterns.length > 0 && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 text-[10px] text-white/40 flex-shrink-0">
                          <Zap className="w-3 h-3" />
                          {email.analysis.patterns.length} pattern{email.analysis.patterns.length > 1 ? 's' : ''}
                        </div>
                      )}

                      {/* Date */}
                      <div className="text-[11px] text-white/20 flex-shrink-0 w-20 text-right">
                        {email.date ? new Date(email.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : ''}
                      </div>

                      {/* Expand */}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-white/20 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-white/20 flex-shrink-0" />
                      )}
                    </div>

                    {/* Expanded Details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-2 border-t border-white/5 space-y-4">
                            {/* Email Meta */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="flex items-center gap-2 text-xs text-white/40">
                                <User className="w-3.5 h-3.5" />
                                <span className="text-white/60">From:</span> {email.from}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-white/40">
                                <Calendar className="w-3.5 h-3.5" />
                                <span className="text-white/60">Date:</span> {email.date ? new Date(email.date).toLocaleString() : 'N/A'}
                              </div>
                            </div>

                            {/* Analysis Results */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* Detected Patterns */}
                              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                                <h5 className="text-xs font-semibold text-white/50 mb-3 flex items-center gap-2">
                                  <Eye className="w-3.5 h-3.5" />
                                  Detected Patterns
                                </h5>
                                {email.analysis.patterns.length > 0 ? (
                                  <div className="space-y-2">
                                    {email.analysis.patterns.map((p, i) => (
                                      <div key={i} className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <div className="w-1.5 h-1.5 rounded-full bg-danger-400" />
                                          <span className="text-xs text-white/60">{p.label}</span>
                                        </div>
                                        <span className="text-[10px] text-white/30">{p.matches} match{p.matches > 1 ? 'es' : ''}</span>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs text-white/20">No fraud patterns detected</p>
                                )}
                              </div>

                              {/* Risk Breakdown */}
                              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                                <h5 className="text-xs font-semibold text-white/50 mb-3 flex items-center gap-2">
                                  <Tag className="w-3.5 h-3.5" />
                                  Analysis Details
                                </h5>
                                <div className="space-y-2 text-xs">
                                  <div className="flex justify-between">
                                    <span className="text-white/40">Scam Type</span>
                                    <span className="text-white/70 font-medium">{email.analysis.scamType || 'None'}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-white/40">Risk Score</span>
                                    <span className={`font-bold ${risk.text}`}>{email.analysis.score}/100</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-white/40">Intent</span>
                                    <span className="text-white/70">{email.analysis.intent?.label || 'Unknown'}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-white/40">Status</span>
                                    <span className={`font-semibold ${risk.text}`}>{email.analysis.status?.label || 'N/A'}</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Email Body Preview */}
                            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                              <h5 className="text-xs font-semibold text-white/50 mb-2">Email Content Preview</h5>
                              <p className="text-xs text-white/40 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto scrollbar-thin">
                                {email.body || email.snippet || 'No content available'}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Empty state after scan */}
            {!scanning && connected && analyzedEmails.length === 0 && emails.length === 0 && (
              <div className="glass-card p-12 text-center">
                <Inbox className="w-12 h-12 text-white/10 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-white/40">No emails scanned yet</h3>
                <p className="text-xs text-white/20 mt-1">Click "Scan Inbox" to analyze your emails for fraud</p>
              </div>
            )}

            {/* No results after filter */}
            {!scanning && filtered.length === 0 && analyzedEmails.length > 0 && (
              <div className="glass-card p-8 text-center">
                <ShieldCheck className="w-10 h-10 text-safe-400/30 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-white/40">No emails match this filter</h3>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
