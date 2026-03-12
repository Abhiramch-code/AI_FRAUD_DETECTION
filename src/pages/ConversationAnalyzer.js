import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquareWarning, Upload, FileText, Clipboard, Send,
  ShieldAlert, ShieldCheck, AlertTriangle, ChevronDown,
  Eye, Zap, Target, Brain, TrendingUp, Info, X, Copy, Check,
  ImagePlus, Camera, Loader2
} from 'lucide-react';
import Tesseract from 'tesseract.js';
import { analyzeConversation, SAMPLE_CONVERSATIONS } from '../engine/fraudDetection';

const RISK_COLORS = {
  FRAUD: { bg: 'bg-danger-500/20', border: 'border-danger-500/30', text: 'text-danger-400', glow: 'glow-danger' },
  SUSPICIOUS: { bg: 'bg-warning-500/20', border: 'border-warning-500/30', text: 'text-warning-400', glow: '' },
  SAFE: { bg: 'bg-safe-500/20', border: 'border-safe-500/30', text: 'text-safe-400', glow: 'glow-safe' },
};

function RiskGauge({ score }) {
  const radius = 80;
  const circumference = Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = score >= 71 ? '#ef4444' : score >= 31 ? '#f59e0b' : '#22c55e';

  return (
    <div className="relative flex items-center justify-center w-full">
      <svg className="w-full max-w-[200px] h-auto" viewBox="0 0 200 120">
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <motion.path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 8px ${color}40)` }}
        />
      </svg>
      <div className="absolute bottom-2 text-center">
        <motion.div
          className="text-4xl font-bold"
          style={{ color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {score}
        </motion.div>
        <div className="text-xs text-white/40 mt-0.5">Risk Score</div>
      </div>
    </div>
  );
}

export default function ConversationAnalyzer() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [copied, setCopied] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const handleAnalyze = () => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    // Simulate analysis delay for UX
    setTimeout(() => {
      const analysis = analyzeConversation(text);
      setResult(analysis);
      setIsAnalyzing(false);
    }, 1500);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setText(ev.target.result);
    reader.readAsText(file);
  };

  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      setText(clipText);
    } catch {
      // Clipboard API not available
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Show preview
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setIsExtracting(true);
    setOcrProgress(0);
    setResult(null);

    try {
      const { data } = await Tesseract.recognize(file, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const extracted = data.text.trim();
      if (extracted) {
        setText(extracted);
      } else {
        setText('[OCR could not extract text from this image. Try a clearer screenshot.]');
      }
    } catch {
      setText('[OCR failed. Please try a different image.]');
    } finally {
      setIsExtracting(false);
      setOcrProgress(0);
      // reset file input so the same file can be re-uploaded
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  const handleCopyResult = () => {
    if (!result) return;
    const summary = `FraudGuard AI Analysis\nRisk Score: ${result.score}/100\nStatus: ${result.status.label}\nScam Type: ${result.scamType}\nPatterns Detected: ${result.patterns.length}\n\nDetected Signals:\n${result.explanations.map(e => `- ${e.signal}: ${e.detail}`).join('\n')}`;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const riskStyle = result ? RISK_COLORS[result.status.label] || RISK_COLORS.SAFE : null;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Eye },
    { id: 'patterns', label: 'Patterns', icon: Target },
    { id: 'explainability', label: 'Explainable AI', icon: Brain },
    { id: 'behavior', label: 'Behavior', icon: TrendingUp },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <MessageSquareWarning className="w-7 h-7 text-primary-400" />
            Conversation Analyzer
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Paste or upload a suspicious conversation for AI-powered fraud analysis
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Input Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Input Card */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-semibold text-white/70">Input Conversation</h3>
              <div className="flex flex-wrap gap-2">
                <button onClick={handlePaste} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white/50 hover:text-white/80 hover:bg-white/10 transition-all">
                  <Clipboard className="w-3.5 h-3.5" /> Paste
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white/50 hover:text-white/80 hover:bg-white/10 transition-all">
                  <Upload className="w-3.5 h-3.5" /> Upload
                </button>
                <button onClick={() => imageInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-500/10 border border-accent-500/20 text-xs text-accent-400 hover:bg-accent-500/20 transition-all">
                  <Camera className="w-3.5 h-3.5" /> Screenshot
                </button>
                <input ref={fileInputRef} type="file" accept=".txt,.csv,.json" onChange={handleFileUpload} className="hidden" />
                <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </div>
            </div>

            {/* Screenshot Preview + OCR Progress */}
            {imagePreview && (
              <div className="relative rounded-xl overflow-hidden border border-accent-500/20 mb-1">
                <img src={imagePreview} alt="Chat screenshot" className="w-full max-h-40 object-cover opacity-80" />
                {isExtracting && (
                  <div className="absolute inset-0 bg-surface-100/80 backdrop-blur-sm flex flex-col items-center justify-center">
                    <Loader2 className="w-6 h-6 text-accent-400 animate-spin mb-2" />
                    <p className="text-xs text-accent-400 font-medium">Extracting text... {ocrProgress}%</p>
                    <div className="w-40 h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-accent-500 rounded-full transition-all" style={{ width: `${ocrProgress}%` }} />
                    </div>
                  </div>
                )}
                {!isExtracting && (
                  <button onClick={clearImage} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-surface-100/80 border border-white/10 flex items-center justify-center text-white/50 hover:text-white/80 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the suspicious conversation here, or upload a screenshot of the chat...&#10;&#10;Example: 'Dear customer, your bank account will be blocked. Share your OTP immediately...'"
              className={`glass-input w-full ${imagePreview ? 'h-36' : 'h-56'} resize-none text-sm leading-relaxed`}
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-white/30">{text.length} characters | {text.split(/\s+/).filter(Boolean).length} words</span>
              <div className="flex gap-2">
                {text && (
                  <button onClick={() => { setText(''); setResult(null); clearImage(); }} className="glass-button-ghost !px-4 !py-2 text-xs">
                    Clear
                  </button>
                )}
                <button
                  onClick={handleAnalyze}
                  disabled={!text.trim() || isAnalyzing}
                  className="glass-button !px-5 !py-2 text-sm flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Analyze
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Sample Conversations */}
          <div className="glass-card overflow-hidden">
            <button
              onClick={() => setShowSamples(!showSamples)}
              className="w-full flex items-center justify-between p-4 text-sm text-white/50 hover:text-white/80 transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" /> Sample Conversations
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showSamples ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {showSamples && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-2">
                    {SAMPLE_CONVERSATIONS.map((sample, i) => (
                      <button
                        key={i}
                        onClick={() => { setText(sample.text); setResult(null); }}
                        className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/15 transition-all text-xs text-white/60 hover:text-white/80"
                      >
                        <span className="font-medium text-primary-400">{sample.title}</span>
                        <p className="mt-1 line-clamp-2">{sample.text.slice(0, 100)}...</p>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-3 space-y-4">
          <AnimatePresence mode="wait">
            {isAnalyzing && (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="glass-card p-12 flex flex-col items-center justify-center"
              >
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
                  <Brain className="w-6 h-6 text-primary-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p className="mt-4 text-sm text-white/50">AI Engine Analyzing Conversation...</p>
                <div className="flex gap-1 mt-3">
                  {['NLP Processing', 'Pattern Detection', 'Risk Scoring'].map((step, i) => (
                    <motion.span
                      key={step}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.5 }}
                      className="text-xs px-2 py-1 rounded-md bg-primary-500/10 text-primary-400/60"
                    >
                      {step}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            )}

            {result && !isAnalyzing && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Alert Banner */}
                {result.alert && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`glass-card p-5 ${riskStyle.border} ${riskStyle.glow}`}
                  >
                    <div className="flex items-start gap-3">
                      <ShieldAlert className={`w-6 h-6 ${riskStyle.text} flex-shrink-0 mt-0.5`} />
                      <div className="flex-1">
                        <h3 className={`font-bold ${riskStyle.text}`}>{result.alert.title}</h3>
                        <p className="text-sm text-white/60 mt-1">{result.alert.message}</p>
                        <p className="text-sm text-white/80 mt-2 font-medium">{result.alert.advice}</p>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {result.alert.actions.map((action) => (
                            <span key={action} className={`px-3 py-1 rounded-lg text-xs font-medium ${riskStyle.bg} ${riskStyle.text} ${riskStyle.border} border`}>
                              {action}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button onClick={handleCopyResult} className="text-white/30 hover:text-white/60 transition-colors">
                        {copied ? <Check className="w-4 h-4 text-safe-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Score + Status Card */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="glass-card p-5 flex flex-col items-center justify-center overflow-hidden">
                    <RiskGauge score={result.score} />
                  </div>
                  <div className="glass-card p-5 flex flex-col justify-center space-y-3">
                    <div>
                      <span className="text-xs text-white/30 uppercase tracking-wider">Status</span>
                      <div className={`mt-1 ${result.status.label === 'FRAUD' ? 'status-fraud' : result.status.label === 'SUSPICIOUS' ? 'status-suspicious' : 'status-safe'}`}>
                        {result.status.label === 'FRAUD' ? <ShieldAlert className="w-3.5 h-3.5" /> : result.status.label === 'SUSPICIOUS' ? <AlertTriangle className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                        {result.status.label}
                      </div>
                    </div>
                    <div>
                      <span className="text-xs text-white/30 uppercase tracking-wider">Scam Type</span>
                      <p className="text-sm font-medium text-white/80 mt-1">{result.scamType}</p>
                    </div>
                  </div>
                  <div className="glass-card p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/30">Patterns</span>
                      <span className="text-lg font-bold text-primary-400">{result.patterns.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/30">Intents</span>
                      <span className="text-lg font-bold text-accent-400">{result.intents.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/30">Signals</span>
                      <span className="text-lg font-bold text-warning-400">{result.behaviorSignals.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/30">Words</span>
                      <span className="text-sm font-medium text-white/50">{result.metadata.wordCount}</span>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="glass-card overflow-hidden">
                  <div className="flex border-b border-white/5 overflow-x-auto">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${
                          activeTab === tab.id
                            ? 'text-primary-400 border-primary-500 bg-primary-500/5'
                            : 'text-white/40 border-transparent hover:text-white/60 hover:bg-white/5'
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-5">
                    {activeTab === 'overview' && (
                      <div className="space-y-4">
                        {/* Risk Level Bar */}
                        <div>
                          <div className="flex justify-between text-xs mb-2">
                            <span className="text-safe-400">Safe (0-30)</span>
                            <span className="text-warning-400">Suspicious (31-70)</span>
                            <span className="text-danger-400">Fraud (71-100)</span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-full overflow-hidden flex">
                            <div className="w-[30%] bg-gradient-to-r from-safe-600 to-safe-500" />
                            <div className="w-[40%] bg-gradient-to-r from-warning-600 to-warning-500" />
                            <div className="w-[30%] bg-gradient-to-r from-danger-600 to-danger-500" />
                          </div>
                          <motion.div
                            className="w-3 h-3 bg-white rounded-full border-2 border-surface-100 -mt-2.5 relative z-10"
                            initial={{ marginLeft: '0%' }}
                            animate={{ marginLeft: `calc(${result.score}% - 6px)` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                          />
                        </div>

                        {/* Categories Detected */}
                        <div>
                          <h4 className="text-sm font-medium text-white/60 mb-3">Categories Detected</h4>
                          <div className="flex flex-wrap gap-2">
                            {result.metadata.categories.map((cat) => (
                              <span key={cat} className="px-3 py-1.5 rounded-lg bg-primary-500/10 border border-primary-500/20 text-xs text-primary-400 font-medium">
                                {cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                              </span>
                            ))}
                            {result.metadata.categories.length === 0 && (
                              <span className="text-sm text-white/30">No scam categories detected</span>
                            )}
                          </div>
                        </div>

                        {/* Intents */}
                        {result.intents.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-white/60 mb-3">Detected Intents</h4>
                            <div className="space-y-2">
                              {result.intents.map((intent, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/5">
                                  <span className="text-sm text-white/70">{intent.label}</span>
                                  <span className="text-xs font-mono text-accent-400">+{intent.score} pts</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'patterns' && (
                      <div className="space-y-3">
                        {result.patterns.length === 0 ? (
                          <div className="text-center py-8">
                            <ShieldCheck className="w-12 h-12 text-safe-400/40 mx-auto" />
                            <p className="text-sm text-white/40 mt-3">No scam patterns detected</p>
                          </div>
                        ) : (
                          result.patterns.map((pattern, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Target className="w-4 h-4 text-danger-400" />
                                  <span className="text-sm font-semibold text-white/80">{pattern.label}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-mono text-white/40">Weight: {pattern.weight}</span>
                                  <div className="px-2 py-0.5 rounded-md bg-danger-500/20 text-danger-400 text-xs font-bold">
                                    {Math.round(pattern.confidence)}%
                                  </div>
                                </div>
                              </div>
                              <p className="text-xs text-white/40">{pattern.description}</p>
                              <div className="flex flex-wrap gap-1.5">
                                {pattern.matchedKeywords.map((kw) => (
                                  <span key={kw} className="px-2 py-0.5 rounded-md bg-danger-500/10 border border-danger-500/20 text-[11px] text-danger-400 font-mono">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            </motion.div>
                          ))
                        )}
                      </div>
                    )}

                    {activeTab === 'explainability' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-primary-500/10 border border-primary-500/20">
                          <Info className="w-4 h-4 text-primary-400 flex-shrink-0" />
                          <p className="text-xs text-primary-300">
                            Explainable AI shows exactly <span className="font-semibold">why</span> this conversation was flagged, providing full transparency into the detection process.
                          </p>
                        </div>
                        {result.explanations.map((exp, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            className="p-4 rounded-xl bg-white/[0.03] border border-white/5"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-semibold text-white/80 flex items-center gap-2">
                                <Zap className={`w-3.5 h-3.5 ${
                                  exp.severity === 'critical' ? 'text-danger-400' :
                                  exp.severity === 'high' ? 'text-warning-400' : 'text-primary-400'
                                }`} />
                                {exp.signal}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                                exp.severity === 'critical' ? 'bg-danger-500/20 text-danger-400' :
                                exp.severity === 'high' ? 'bg-warning-500/20 text-warning-400' : 'bg-primary-500/20 text-primary-400'
                              }`}>
                                {exp.severity}
                              </span>
                            </div>
                            <p className="text-xs text-white/50">{exp.detail}</p>
                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
                              <span className="text-[11px] text-white/30 font-mono">{exp.evidence}</span>
                              <span className="text-[11px] text-accent-400 font-mono">{exp.impact}</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {activeTab === 'behavior' && (
                      <div className="space-y-3">
                        {result.behaviorSignals.length === 0 ? (
                          <div className="text-center py-8">
                            <ShieldCheck className="w-12 h-12 text-safe-400/40 mx-auto" />
                            <p className="text-sm text-white/40 mt-3">No suspicious behavioral signals detected</p>
                          </div>
                        ) : (
                          result.behaviorSignals.map((signal, i) => (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.03] border border-white/5"
                            >
                              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                signal.severity === 'high' ? 'bg-danger-400' :
                                signal.severity === 'medium' ? 'bg-warning-400' : 'bg-primary-400'
                              }`} />
                              <div className="flex-1">
                                <span className="text-sm font-medium text-white/70">
                                  {signal.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                </span>
                                <p className="text-xs text-white/40 mt-0.5">{signal.description}</p>
                              </div>
                              <span className={`text-xs font-medium px-2 py-1 rounded-md ${
                                signal.severity === 'high' ? 'bg-danger-500/20 text-danger-400' :
                                signal.severity === 'medium' ? 'bg-warning-500/20 text-warning-400' : 'bg-primary-500/20 text-primary-400'
                              }`}>
                                {signal.severity}
                              </span>
                            </motion.div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {!result && !isAnalyzing && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-16 flex flex-col items-center justify-center text-center"
              >
                <div className="w-20 h-20 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center mb-4">
                  <Brain className="w-10 h-10 text-primary-400/50" />
                </div>
                <h3 className="text-lg font-semibold text-white/50">Ready to Analyze</h3>
                <p className="text-sm text-white/30 mt-2 max-w-sm">
                  Paste a suspicious conversation or upload a file to begin AI-powered fraud analysis
                </p>
                <div className="flex items-center gap-6 mt-6">
                  {[
                    { icon: Zap, label: 'NLP Analysis' },
                    { icon: Target, label: 'Pattern Detection' },
                    { icon: ShieldAlert, label: 'Risk Scoring' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-white/20">
                      <item.icon className="w-4 h-4" />
                      <span className="text-xs">{item.label}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
