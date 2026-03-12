import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, ShieldAlert, AlertTriangle, ShieldCheck, Eye, X,
  Search, Filter, ChevronDown, ChevronRight, Clock,
  MessageSquare, User, Zap, Target, ExternalLink, Hash
} from 'lucide-react';
import { generateSampleAlerts, analyzeConversation, SAMPLE_CONVERSATIONS } from '../engine/fraudDetection';

export default function FraudAlerts() {
  const [alerts] = useState(generateSampleAlerts);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const filteredAlerts = alerts.filter(a => {
    const matchesSearch = searchQuery === '' ||
      a.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.scamType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleViewAnalysis = (alert) => {
    setSelectedAlert(alert);
    // Use sample conversation text to generate analysis for the detail view
    const sampleText = SAMPLE_CONVERSATIONS[0].text;
    const result = analyzeConversation(sampleText);
    setAnalysis(result);
    setShowAnalysis(true);
  };

  const statusConfig = {
    FRAUD: { icon: ShieldAlert, class: 'status-fraud', color: 'text-danger-400', bg: 'bg-danger-500/10' },
    SUSPICIOUS: { icon: AlertTriangle, class: 'status-suspicious', color: 'text-warning-400', bg: 'bg-warning-500/10' },
    SAFE: { icon: ShieldCheck, class: 'status-safe', color: 'text-safe-400', bg: 'bg-safe-500/10' },
  };

  const fraudCount = alerts.filter(a => a.status === 'FRAUD').length;
  const suspiciousCount = alerts.filter(a => a.status === 'SUSPICIOUS').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Bell className="w-7 h-7 text-warning-400" />
            Fraud Alert Center
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Monitor and investigate flagged conversations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-danger-500/10 border border-danger-500/20">
            <ShieldAlert className="w-3.5 h-3.5 text-danger-400" />
            <span className="text-xs text-danger-400 font-medium">{fraudCount} Fraud</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-warning-500/10 border border-warning-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-warning-400" />
            <span className="text-xs text-warning-400 font-medium">{suspiciousCount} Suspicious</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts by ID, user, scam type..."
            className="glass-input w-full !pl-10 !py-2.5 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-white/30" />
          {['all', 'FRAUD', 'SUSPICIOUS'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterStatus === status
                  ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                  : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10'
              }`}
            >
              {status === 'all' ? 'All' : status}
            </button>
          ))}
        </div>
        <span className="text-xs text-white/30">{filteredAlerts.length} results</span>
      </div>

      {/* Alerts Table */}
      <div className="glass-card overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-3 border-b border-white/5 bg-white/[0.02]">
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">ID</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">User</div>
          <div className="col-span-2 text-xs font-semibold text-white/30 uppercase tracking-wider">Scam Type</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Risk</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Status</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Channel</div>
          <div className="col-span-3 text-xs font-semibold text-white/30 uppercase tracking-wider">Summary</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Time</div>
          <div className="col-span-1 text-xs font-semibold text-white/30 uppercase tracking-wider">Action</div>
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-white/5">
          {filteredAlerts.map((alert, i) => {
            const sc = statusConfig[alert.status] || statusConfig.SUSPICIOUS;
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="grid grid-cols-12 gap-3 px-5 py-3.5 items-center hover:bg-white/[0.03] transition-colors cursor-pointer group"
                onClick={() => handleViewAnalysis(alert)}
              >
                <div className="col-span-1 min-w-0">
                  <span className="text-xs font-mono text-primary-400">{alert.id.slice(-3)}</span>
                </div>
                <div className="col-span-1 min-w-0">
                  <span className="text-xs text-white/60 font-mono truncate block">{alert.userId}</span>
                </div>
                <div className="col-span-2 min-w-0">
                  <span className="text-sm text-white/70 font-medium truncate block">{alert.scamType}</span>
                </div>
                <div className="col-span-1 min-w-0">
                  <div className={`inline-flex items-center justify-center w-10 h-6 rounded-md text-xs font-bold ${
                    alert.riskScore >= 71 ? 'bg-danger-500/20 text-danger-400' :
                    alert.riskScore >= 31 ? 'bg-warning-500/20 text-warning-400' : 'bg-safe-500/20 text-safe-400'
                  }`}>
                    {alert.riskScore}
                  </div>
                </div>
                <div className="col-span-1 min-w-0">
                  <span className={`${sc.class} text-[10px] whitespace-nowrap`}>{alert.status}</span>
                </div>
                <div className="col-span-1 min-w-0">
                  <span className="text-[10px] text-white/40 px-1.5 py-1 rounded-md bg-white/5 truncate block text-center">{alert.channel}</span>
                </div>
                <div className="col-span-3 min-w-0">
                  <p className="text-xs text-white/50 truncate">{alert.summary}</p>
                </div>
                <div className="col-span-1 min-w-0">
                  <span className="text-[11px] text-white/30 whitespace-nowrap">
                    {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="col-span-1 min-w-0">
                  <button className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300">
                    View <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {filteredAlerts.length === 0 && (
          <div className="py-16 text-center">
            <Bell className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-sm text-white/30">No alerts match your filters</p>
          </div>
        )}
      </div>

      {/* Detail Panel Modal */}
      <AnimatePresence>
        {showAnalysis && selectedAlert && analysis && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
            onClick={() => setShowAnalysis(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-3xl max-h-[85vh] overflow-y-auto glass-card p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    selectedAlert.status === 'FRAUD' ? 'bg-danger-500/20 border border-danger-500/30' : 'bg-warning-500/20 border border-warning-500/30'
                  }`}>
                    {selectedAlert.status === 'FRAUD' ? <ShieldAlert className="w-5 h-5 text-danger-400" /> : <AlertTriangle className="w-5 h-5 text-warning-400" />}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Alert {selectedAlert.id}</h2>
                    <p className="text-xs text-white/40">{selectedAlert.scamType} | {selectedAlert.channel}</p>
                  </div>
                </div>
                <button onClick={() => setShowAnalysis(false)} className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white/80 transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Alert Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'User ID', value: selectedAlert.userId, icon: User },
                  { label: 'Risk Score', value: `${selectedAlert.riskScore}/100`, icon: Target },
                  { label: 'Status', value: selectedAlert.status, icon: ShieldAlert },
                  { label: 'Time', value: new Date(selectedAlert.timestamp).toLocaleDateString(), icon: Clock },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                    <div className="flex items-center gap-1.5 mb-1">
                      <item.icon className="w-3 h-3 text-white/30" />
                      <span className="text-[11px] text-white/30">{item.label}</span>
                    </div>
                    <span className="text-sm font-medium text-white/80">{item.value}</span>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
                <h4 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Summary</h4>
                <p className="text-sm text-white/60">{selectedAlert.summary}</p>
              </div>

              {/* Analysis Results */}
              <div>
                <h4 className="text-sm font-semibold text-white/70 mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary-400" />
                  AI Analysis Results
                </h4>
                <div className="space-y-2">
                  {analysis.explanations.slice(0, 6).map((exp, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        exp.severity === 'critical' ? 'bg-danger-400' :
                        exp.severity === 'high' ? 'bg-warning-400' : 'bg-primary-400'
                      }`} />
                      <div className="flex-1">
                        <span className="text-sm font-medium text-white/70">{exp.signal}</span>
                        <p className="text-xs text-white/40">{exp.detail}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-md ${
                        exp.severity === 'critical' ? 'bg-danger-500/20 text-danger-400' :
                        exp.severity === 'high' ? 'bg-warning-500/20 text-warning-400' : 'bg-primary-500/20 text-primary-400'
                      }`}>
                        {exp.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detected Patterns */}
              <div>
                <h4 className="text-sm font-semibold text-white/70 mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-danger-400" />
                  Detected Patterns
                </h4>
                <div className="flex flex-wrap gap-2">
                  {analysis.patterns.map((p, i) => (
                    <span key={i} className="px-3 py-1.5 rounded-lg bg-danger-500/10 border border-danger-500/20 text-xs text-danger-400 font-medium">
                      {p.label} ({Math.round(p.confidence)}%)
                    </span>
                  ))}
                </div>
              </div>

              {/* Matched Keywords */}
              <div>
                <h4 className="text-sm font-semibold text-white/70 mb-3">Matched Keywords</h4>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.patterns.flatMap(p => p.matchedKeywords).slice(0, 20).map((kw, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-white/50 font-mono">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
