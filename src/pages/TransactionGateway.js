import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRightLeft, Send, Ban, CheckCircle2, Clock, Zap, Eye,
  CreditCard, IndianRupee, RefreshCw,
  ChevronDown, Play, Pause, Radio,
  BarChart3, ShieldAlert, Activity, Layers
} from 'lucide-react';
import {
  processTransaction, SAMPLE_CONVERSATIONS, generateSampleTransactions,
  generateRandomTransaction, PAYMENT_APPS,
} from '../engine/fraudDetection';

// ---- Decision Config ----
const DECISION_CONFIG = {
  APPROVED:        { icon: CheckCircle2, bg: 'bg-safe-500/10',    border: 'border-safe-500/20',    text: 'text-safe-400',    label: 'APPROVED' },
  TERMINATED:      { icon: Ban,          bg: 'bg-danger-500/10',  border: 'border-danger-500/20',  text: 'text-danger-400',  label: 'TERMINATED' },
  HELD_FOR_REVIEW: { icon: Clock,        bg: 'bg-warning-500/10', border: 'border-warning-500/20', text: 'text-warning-400', label: 'HELD' },
  PENDING:         { icon: Radio,        bg: 'bg-primary-500/10', border: 'border-primary-500/20', text: 'text-primary-400', label: 'ANALYZING' },
};

// ---- Helpers ----
function AppBadge({ appId, size = 'sm' }) {
  const app = PAYMENT_APPS[appId];
  if (!app) return null;
  const sz = size === 'sm' ? 'w-5 h-5 text-[9px]' : 'w-7 h-7 text-[11px]';
  return (
    <div
      className={`${sz} rounded-md flex items-center justify-center font-bold shrink-0 border`}
      style={{ backgroundColor: app.color + '22', borderColor: app.color + '44', color: app.color }}
      title={app.name}
    >
      {app.name.charAt(0)}
    </div>
  );
}

function StatusPill({ decision }) {
  const dc = DECISION_CONFIG[decision] || DECISION_CONFIG.PENDING;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${dc.bg} ${dc.text} border ${dc.border}`}>
      <dc.icon className="w-3 h-3" />
      {dc.label}
    </span>
  );
}

function LiveDot() {
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger-400 opacity-75" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-danger-500" />
    </span>
  );
}

// ---- Main Component ----
export default function TransactionGateway() {
  // Live feed state
  const [isStreaming, setIsStreaming] = useState(false);
  const [feedTxns, setFeedTxns] = useState([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, terminated: 0, held: 0, totalAmount: 0, blockedAmount: 0 });
  const [selectedTx, setSelectedTx] = useState(null);
  const [streamSpeed, setStreamSpeed] = useState(2000);
  const intervalRef = useRef(null);

  // Manual entry state
  const [showManual, setShowManual] = useState(false);
  const [txForm, setTxForm] = useState({ id: '', amount: '', recipient: '', method: 'UPI', description: '', sourceApp: 'phonepe' });
  const [conversationText, setConversationText] = useState('');
  const [manualResult, setManualResult] = useState(null);
  const [isManualProcessing, setIsManualProcessing] = useState(false);

  // Process one incoming transaction (add pending, then resolve)
  const ingestTransaction = useCallback(() => {
    const rawTx = generateRandomTransaction();

    // Add as PENDING first
    setFeedTxns(prev => [{ ...rawTx, status: 'PENDING', _animState: 'analyzing' }, ...prev].slice(0, 100));

    // After a short delay, run fraud analysis and update
    const delay = 800 + Math.random() * 1200;
    setTimeout(() => {
      const result = processTransaction(rawTx, rawTx.conversationText);
      setFeedTxns(prev =>
        prev.map(tx =>
          tx.id === rawTx.id
            ? { ...tx, status: result.decision, decision: result.decision, analysis: result.analysis, reason: result.reason, advice: result.advice, actions: result.actions, _animState: 'done' }
            : tx
        )
      );
      setStats(prev => ({
        total: prev.total + 1,
        approved: prev.approved + (result.decision === 'APPROVED' ? 1 : 0),
        terminated: prev.terminated + (result.decision === 'TERMINATED' ? 1 : 0),
        held: prev.held + (result.decision === 'HELD_FOR_REVIEW' ? 1 : 0),
        totalAmount: prev.totalAmount + rawTx.amount,
        blockedAmount: prev.blockedAmount + (result.decision === 'TERMINATED' ? rawTx.amount : 0),
      }));
    }, delay);
  }, []);

  // Start / stop streaming
  useEffect(() => {
    if (isStreaming) {
      ingestTransaction();
      intervalRef.current = setInterval(ingestTransaction, streamSpeed);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isStreaming, streamSpeed, ingestTransaction]);

  // Manual process
  const handleManualProcess = () => {
    if (!conversationText.trim()) return;
    setIsManualProcessing(true);
    setManualResult(null);
    const transaction = {
      id: txForm.id || `TXN-${Date.now().toString().slice(-5)}`,
      amount: parseFloat(txForm.amount) || 0,
      recipient: txForm.recipient || 'Unknown',
      method: txForm.method,
      description: txForm.description || 'N/A',
      sourceApp: txForm.sourceApp,
    };
    setTimeout(() => {
      const result = processTransaction(transaction, conversationText);
      setManualResult(result);
      setIsManualProcessing(false);
      const fullTx = { ...transaction, ...result, conversationText, receivedAt: new Date().toISOString(), _animState: 'done' };
      setFeedTxns(prev => [fullTx, ...prev].slice(0, 100));
      setStats(prev => ({
        total: prev.total + 1,
        approved: prev.approved + (result.decision === 'APPROVED' ? 1 : 0),
        terminated: prev.terminated + (result.decision === 'TERMINATED' ? 1 : 0),
        held: prev.held + (result.decision === 'HELD_FOR_REVIEW' ? 1 : 0),
        totalAmount: prev.totalAmount + (parseFloat(txForm.amount) || 0),
        blockedAmount: prev.blockedAmount + (result.decision === 'TERMINATED' ? (parseFloat(txForm.amount) || 0) : 0),
      }));
    }, 1500);
  };

  const handleReset = () => {
    setFeedTxns([]);
    setStats({ total: 0, approved: 0, terminated: 0, held: 0, totalAmount: 0, blockedAmount: 0 });
    setSelectedTx(null);
    setManualResult(null);
    setIsStreaming(false);
  };

  const handleLoadSample = (i) => {
    const samples = generateSampleTransactions();
    const tx = samples[i];
    setTxForm({ id: tx.id, amount: tx.amount.toString(), recipient: tx.recipient, method: tx.method, description: tx.description, sourceApp: tx.sourceApp });
    const convIndex = Math.min(i, SAMPLE_CONVERSATIONS.length - 1);
    setConversationText(SAMPLE_CONVERSATIONS[convIndex].text);
    setManualResult(null);
  };

  const appCounts = feedTxns.reduce((acc, tx) => {
    if (tx.status !== 'PENDING') acc[tx.sourceApp] = (acc[tx.sourceApp] || 0) + 1;
    return acc;
  }, {});

  const dc = manualResult ? DECISION_CONFIG[manualResult.decision] : null;

  return (
    <div className="max-w-[1400px] mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <ArrowRightLeft className="w-7 h-7 text-primary-400" />
            Transaction Gateway
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Real-time fraud screening for simultaneous transactions from PhonePe, GPay, Paytm, CRED, Amazon Pay & more
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Stream Speed */}
          <div className="flex items-center gap-2 text-xs text-white/30">
            <span>Speed</span>
            {[3000, 2000, 1000, 500].map(ms => (
              <button
                key={ms}
                onClick={() => setStreamSpeed(ms)}
                className={`px-2 py-1 rounded-md border transition-all ${
                  streamSpeed === ms
                    ? 'bg-primary-500/20 text-primary-400 border-primary-500/30'
                    : 'bg-white/5 text-white/30 border-white/5 hover:bg-white/10'
                }`}
              >
                {ms >= 1000 ? `${ms/1000}s` : `${ms}ms`}
              </button>
            ))}
          </div>
          {/* Stream Toggle */}
          <button
            onClick={() => setIsStreaming(!isStreaming)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
              isStreaming
                ? 'bg-danger-500/15 text-danger-400 border-danger-500/25 hover:bg-danger-500/25'
                : 'bg-safe-500/15 text-safe-400 border-safe-500/25 hover:bg-safe-500/25'
            }`}
          >
            {isStreaming ? <><Pause className="w-4 h-4" /> Stop Feed</> : <><Play className="w-4 h-4" /> Start Live Feed</>}
          </button>
          <button onClick={handleReset} className="p-2 rounded-lg bg-white/5 border border-white/5 text-white/30 hover:text-white/60 transition-colors" title="Reset all">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Total Processed', value: stats.total, icon: Layers, color: 'text-primary-400', bg: 'bg-primary-500/10' },
          { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: 'text-safe-400', bg: 'bg-safe-500/10' },
          { label: 'Terminated', value: stats.terminated, icon: Ban, color: 'text-danger-400', bg: 'bg-danger-500/10' },
          { label: 'Held for Review', value: stats.held, icon: Clock, color: 'text-warning-400', bg: 'bg-warning-500/10' },
          { label: 'Total Volume', value: `₹${(stats.totalAmount / 1000).toFixed(1)}K`, icon: IndianRupee, color: 'text-accent-400', bg: 'bg-accent-500/10' },
          { label: 'Blocked Amount', value: `₹${(stats.blockedAmount / 1000).toFixed(1)}K`, icon: ShieldAlert, color: 'text-danger-400', bg: 'bg-danger-500/10' },
          { label: 'Fraud Rate', value: stats.total > 0 ? `${((stats.terminated / stats.total) * 100).toFixed(1)}%` : '—', icon: BarChart3, color: 'text-warning-400', bg: 'bg-warning-500/10' },
          { label: 'Approval Rate', value: stats.total > 0 ? `${((stats.approved / stats.total) * 100).toFixed(1)}%` : '—', icon: Activity, color: 'text-safe-400', bg: 'bg-safe-500/10' },
        ].map(s => (
          <div key={s.label} className="glass-card p-3 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
              <s.icon className={`w-4 h-4 ${s.color}`} />
            </div>
            <div>
              <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-white/30 leading-tight">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Payment App Source Chips */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-white/25 mr-1">Sources:</span>
        {Object.values(PAYMENT_APPS).map(app => (
          <div
            key={app.id}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium"
            style={{ backgroundColor: app.color + '12', borderColor: app.color + '30', color: app.color }}
          >
            <div
              className="w-3.5 h-3.5 rounded flex items-center justify-center text-[8px] font-bold"
              style={{ backgroundColor: app.color + '33' }}
            >
              {app.name.charAt(0)}
            </div>
            {app.name}
            {appCounts[app.id] ? <span className="ml-1 opacity-60">({appCounts[app.id]})</span> : null}
          </div>
        ))}
        {isStreaming && <span className="flex items-center gap-1.5 text-xs text-danger-400 ml-2"><LiveDot /> Live</span>}
      </div>

      {/* Main Grid: Feed + Detail / Manual */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Live Transaction Feed */}
        <div className="lg:col-span-3 glass-card overflow-hidden flex flex-col" style={{ maxHeight: '70vh' }}>
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
            <h3 className="text-sm font-semibold text-white/70 flex items-center gap-2">
              <Radio className="w-4 h-4 text-primary-400" />
              Incoming Transaction Feed
              {isStreaming && <span className="text-[10px] font-normal text-danger-400 flex items-center gap-1 ml-1"><LiveDot /> Live</span>}
            </h3>
            <div className="text-[10px] text-white/25">
              {feedTxns.length} transactions | Simultaneous multi-app processing
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.03]">
            <AnimatePresence initial={false}>
              {feedTxns.length === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-10 text-center">
                  <Radio className="w-10 h-10 text-white/10 mx-auto mb-3" />
                  <p className="text-sm text-white/30">No transactions yet. Click <span className="text-safe-400 font-medium">Start Live Feed</span> to simulate incoming payments from multiple apps simultaneously.</p>
                </motion.div>
              )}
              {feedTxns.map((tx) => {
                const app = PAYMENT_APPS[tx.sourceApp];
                const isPending = tx.status === 'PENDING';
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, x: -30, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: 'auto' }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    onClick={() => !isPending && setSelectedTx(tx)}
                    className={`flex items-center gap-3 px-5 py-3 cursor-pointer transition-colors ${
                      selectedTx?.id === tx.id ? 'bg-primary-500/10' : 'hover:bg-white/[0.03]'
                    } ${isPending ? 'opacity-70' : ''}`}
                  >
                    {/* App Badge */}
                    <AppBadge appId={tx.sourceApp} size="sm" />

                    {/* ID + App */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-white/50">{tx.id}</span>
                        {app && <span className="text-[10px] font-medium" style={{ color: app.color }}>{app.name}</span>}
                      </div>
                      <div className="text-[11px] text-white/30 truncate">{tx.recipient} — {tx.description}</div>
                    </div>

                    {/* Amount */}
                    <div className="text-right mr-3">
                      <div className="text-sm font-bold text-white/70">₹{tx.amount.toLocaleString()}</div>
                      <div className="text-[10px] text-white/20">{tx.method}</div>
                    </div>

                    {/* Risk Score (if processed) */}
                    {!isPending && tx.analysis && (
                      <div className={`w-10 text-center ${
                        tx.analysis.score >= 71 ? 'text-danger-400' : tx.analysis.score >= 31 ? 'text-warning-400' : 'text-safe-400'
                      }`}>
                        <div className="text-sm font-bold">{tx.analysis.score}</div>
                        <div className="text-[9px] opacity-50">risk</div>
                      </div>
                    )}

                    {/* Status */}
                    {isPending ? (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary-500/10 border border-primary-500/20">
                        <div className="w-3 h-3 border-2 border-primary-400/30 border-t-primary-400 rounded-full animate-spin" />
                        <span className="text-[10px] text-primary-400 font-medium">Analyzing</span>
                      </div>
                    ) : (
                      <StatusPill decision={tx.decision || tx.status} />
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Panel: Detail View / Manual Entry */}
        <div className="lg:col-span-2 space-y-4">
          {/* Detail Panel for Selected Transaction */}
          <AnimatePresence mode="wait">
            {selectedTx && (
              <motion.div
                key={selectedTx.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="glass-card overflow-hidden"
              >
                {/* Header */}
                {(() => {
                  const dci = DECISION_CONFIG[selectedTx.decision || selectedTx.status];
                  const appInfo = PAYMENT_APPS[selectedTx.sourceApp];
                  return (
                    <div className={`p-5 ${dci.bg} border-b ${dci.border}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <AppBadge appId={selectedTx.sourceApp} size="md" />
                          <div>
                            <span className="text-sm font-bold text-white/80">{appInfo?.name}</span>
                            <span className="text-xs font-mono text-white/30 ml-2">{selectedTx.id}</span>
                          </div>
                        </div>
                        <StatusPill decision={selectedTx.decision || selectedTx.status} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-2xl font-bold text-white">₹{selectedTx.amount.toLocaleString()}</div>
                          <div className="text-xs text-white/40">{selectedTx.recipient}</div>
                        </div>
                        {selectedTx.analysis && (
                          <div className={`text-center ${dci.text}`}>
                            <div className="text-3xl font-bold">{selectedTx.analysis.score}</div>
                            <div className="text-[10px] opacity-60">Risk Score</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="p-5 space-y-4 max-h-[50vh] overflow-y-auto">
                  {/* Reason & Advice */}
                  {selectedTx.reason && (
                    <div>
                      <p className="text-xs text-white/60">{selectedTx.reason}</p>
                      <p className="text-xs text-white/40 mt-2 p-2.5 rounded-lg bg-white/[0.03] border border-white/5">{selectedTx.advice}</p>
                    </div>
                  )}

                  {/* Transaction Info */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Method', value: selectedTx.method },
                      { label: 'Description', value: selectedTx.description },
                      { label: 'Source App', value: PAYMENT_APPS[selectedTx.sourceApp]?.name },
                      { label: 'Scam Type', value: selectedTx.analysis?.scamType || '—' },
                    ].map(item => (
                      <div key={item.label} className="p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <div className="text-[10px] text-white/25">{item.label}</div>
                        <div className="text-xs font-medium text-white/60 truncate">{item.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Patterns */}
                  {selectedTx.analysis?.patterns?.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-[10px] font-semibold text-white/30 uppercase tracking-wider">Detected Patterns</h4>
                      {selectedTx.analysis.patterns.map((p, i) => (
                        <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/5">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-danger-400" />
                            <span className="text-[11px] text-white/60">{p.label}</span>
                          </div>
                          <span className="text-[10px] font-bold text-danger-400 bg-danger-500/10 px-1.5 py-0.5 rounded">{Math.round(p.confidence)}%</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  {selectedTx.actions && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTx.actions.map(action => (
                        <span key={action} className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-white/5 border border-white/5 text-white/50">
                          {action}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Conversation Context */}
                  {selectedTx.conversationText && (
                    <div>
                      <h4 className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-1.5">Associated Message</h4>
                      <div className="p-3 rounded-lg bg-white/[0.02] border border-white/5 text-[11px] text-white/40 leading-relaxed max-h-32 overflow-y-auto whitespace-pre-wrap">
                        {selectedTx.conversationText}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Manual Entry Toggle */}
          <div className="glass-card overflow-hidden">
            <button
              onClick={() => setShowManual(!showManual)}
              className="w-full flex items-center justify-between p-4 text-sm text-white/50 hover:text-white/80 transition-colors"
            >
              <span className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" /> Manual Transaction Entry
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showManual ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showManual && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="px-5 pb-5 space-y-4">
                    {/* Source App Selector */}
                    <div>
                      <label className="block text-xs text-white/30 mb-1.5">Payment Source</label>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.values(PAYMENT_APPS).map(app => (
                          <button
                            key={app.id}
                            onClick={() => setTxForm(p => ({ ...p, sourceApp: app.id }))}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all ${
                              txForm.sourceApp === app.id
                                ? 'border-opacity-60 scale-105'
                                : 'border-opacity-20 opacity-50 hover:opacity-80'
                            }`}
                            style={{
                              backgroundColor: app.color + (txForm.sourceApp === app.id ? '25' : '10'),
                              borderColor: app.color,
                              color: app.color,
                            }}
                          >
                            {app.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-white/30 mb-1">Transaction ID</label>
                        <input
                          value={txForm.id}
                          onChange={(e) => setTxForm(p => ({ ...p, id: e.target.value }))}
                          placeholder="Auto-generated"
                          className="glass-input w-full !py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-white/30 mb-1">Amount (₹)</label>
                        <input
                          type="number"
                          value={txForm.amount}
                          onChange={(e) => setTxForm(p => ({ ...p, amount: e.target.value }))}
                          placeholder="0.00"
                          className="glass-input w-full !py-2 text-sm"
                          min="0"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-white/30 mb-1">Recipient</label>
                      <input
                        value={txForm.recipient}
                        onChange={(e) => setTxForm(p => ({ ...p, recipient: e.target.value }))}
                        placeholder="Recipient name or UPI ID"
                        className="glass-input w-full !py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-white/30 mb-1">Associated Conversation</label>
                      <textarea
                        value={conversationText}
                        onChange={(e) => setConversationText(e.target.value)}
                        placeholder="Paste the conversation context..."
                        className="glass-input w-full h-28 resize-none text-sm"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex gap-1.5">
                        {generateSampleTransactions().slice(0, 3).map((_, i) => (
                          <button key={i} onClick={() => handleLoadSample(i)} className="text-[10px] text-primary-400/60 hover:text-primary-400 px-2 py-1 rounded bg-primary-500/5 border border-primary-500/10 transition-colors">
                            Sample {i + 1}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={handleManualProcess}
                        disabled={!conversationText.trim() || isManualProcessing}
                        className="glass-button !px-4 !py-2 text-sm flex items-center gap-2 disabled:opacity-40"
                      >
                        {isManualProcessing ? (
                          <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</>
                        ) : (
                          <><Send className="w-3.5 h-3.5" /> Process</>
                        )}
                      </button>
                    </div>

                    {/* Manual Result */}
                    <AnimatePresence>
                      {manualResult && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`p-4 rounded-xl ${dc.bg} border ${dc.border}`}
                        >
                          <div className="flex items-center gap-3">
                            <dc.icon className={`w-8 h-8 ${dc.text}`} />
                            <div className="flex-1">
                              <div className={`text-sm font-bold ${dc.text}`}>
                                {manualResult.decision === 'APPROVED' ? 'Transaction Approved' :
                                 manualResult.decision === 'TERMINATED' ? 'Transaction Terminated' : 'Held for Review'}
                              </div>
                              <p className="text-xs text-white/40 mt-0.5">{manualResult.reason}</p>
                            </div>
                            <div className={`text-2xl font-bold ${dc.text}`}>{manualResult.analysis.score}</div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Empty state when nothing selected and no manual open */}
          {!selectedTx && !showManual && (
            <div className="glass-card p-10 text-center">
              <Eye className="w-10 h-10 text-white/10 mx-auto mb-3" />
              <p className="text-sm text-white/30">Select a transaction from the feed to inspect its fraud analysis, or open Manual Entry to test a specific transaction.</p>
              <div className="flex items-center justify-center gap-2 mt-5">
                {[
                  { score: '0–30', label: 'APPROVE', color: 'text-safe-400', bg: 'bg-safe-500/10', icon: CheckCircle2 },
                  { score: '31–70', label: 'HOLD', color: 'text-warning-400', bg: 'bg-warning-500/10', icon: Clock },
                  { score: '71–100', label: 'TERMINATE', color: 'text-danger-400', bg: 'bg-danger-500/10', icon: Ban },
                ].map(item => (
                  <div key={item.label} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${item.bg} border border-white/5`}>
                    <item.icon className={`w-3 h-3 ${item.color}`} />
                    <div className="text-left">
                      <div className={`text-[10px] font-bold ${item.color}`}>{item.label}</div>
                      <div className="text-[9px] text-white/20">Score {item.score}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
