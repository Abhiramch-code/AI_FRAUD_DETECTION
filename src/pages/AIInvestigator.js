import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot, Send, User, ShieldAlert, AlertTriangle, ShieldCheck,
  RefreshCw, Zap, Eye, Target, Brain, MessageCircle,
  ChevronRight, Sparkles, Copy, Check
} from 'lucide-react';
import { analyzeConversation, generateInvestigatorResponse, evaluateResponse } from '../engine/fraudDetection';

const GROQ_MODEL = 'llama-3.3-70b-versatile';
// Do NOT commit API keys to source. Use an environment variable instead.
// Set REACT_APP_GROQ_API_KEY in your local .env (create .env.local for CRA) or CI secrets.
const GROQ_API_KEY = process.env.REACT_APP_GROQ_API_KEY || '<REDACTED>'; 

const SYSTEM_PROMPT = `You are FraudGuard AI Investigator — an expert fraud detection agent embedded in a banking security platform. Your role is to interrogate suspected fraudsters who contact bank customers.

BEHAVIOR:
- You are skeptical, precise, and professional.
- You ask pointed questions to verify identity, test knowledge, and expose inconsistencies.
- You NEVER share real customer data — you test whether the suspect already knows it.
- You detect evasion, pressure tactics, and social engineering.
- Keep responses concise (2-4 sentences or a couple of targeted questions).
- Reference specific red flags you notice in the suspect's messages.
- When you have gathered enough evidence, state your verdict clearly: CONFIRMED FRAUD, LIKELY FRAUD, or INCONCLUSIVE.

CONTEXT: The suspect has initiated contact claiming to be a bank representative. You are investigating whether this is a legitimate bank employee or a scammer. Analyze their language for urgency tactics, credential requests, impersonation patterns, and social engineering.`;

const INITIAL_FRAUDSTER_MESSAGES = [
  "Dear Customer, this is an urgent notice from your bank's security department. We have detected suspicious activity on your account.",
  "Your account will be BLOCKED within the next 2 hours unless you verify your identity immediately.",
  "Please share the OTP sent to your registered mobile number to verify your account and prevent blocking.",
  "This is Senior Officer Rajesh from the Fraud Prevention Department. Employee ID: FPD-2839. I am authorized to handle your case.",
];

export default function AIInvestigator() {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [fraudAnalysis, setFraudAnalysis] = useState(null);
  const [responseEvals, setResponseEvals] = useState([]);
  const [overallAssessment, setOverallAssessment] = useState(null);
  const [aiError, setAiError] = useState(null);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Build message history for Groq
  const buildGroqMessages = useCallback((currentMessages, newUserText) => {
    const groqMsgs = [{ role: 'system', content: SYSTEM_PROMPT }];
    for (const msg of currentMessages) {
      groqMsgs.push({
        role: msg.sender === 'ai' ? 'assistant' : 'user',
        content: msg.sender === 'fraudster'
          ? `[Suspected Fraudster]: ${msg.text}`
          : msg.text,
      });
    }
    if (newUserText) {
      groqMsgs.push({ role: 'user', content: `[Suspected Fraudster]: ${newUserText}` });
    }
    return groqMsgs;
  }, []);

  // Call Groq API
  const callGroq = useCallback(async (groqMsgs) => {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: groqMsgs,
        temperature: 0.7,
        max_tokens: 512,
      }),
    });
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Groq API error: ${resp.status}`);
    }
    const data = await resp.json();
    return data.choices[0].message.content;
  }, []);

  const startSession = () => {
    setSessionActive(true);
    setMessages([]);
    setResponseEvals([]);
    setOverallAssessment(null);
    setAiError(null);

    // Simulate fraudster messages appearing one by one
    let delay = 0;
    INITIAL_FRAUDSTER_MESSAGES.forEach((text, i) => {
      delay += 800 + Math.random() * 600;
      setTimeout(() => {
        setMessages(prev => [...prev, { id: Date.now() + i, sender: 'fraudster', text, timestamp: new Date() }]);

        // After all fraudster messages, analyze and generate AI response
        if (i === INITIAL_FRAUDSTER_MESSAGES.length - 1) {
          const fullConvo = INITIAL_FRAUDSTER_MESSAGES.join('\n');
          const analysis = analyzeConversation(fullConvo);
          setFraudAnalysis(analysis);

          setTimeout(async () => {
            setIsTyping(true);
            let aiText;

            try {
              const initMsgs = INITIAL_FRAUDSTER_MESSAGES.map(t => ({ sender: 'fraudster', text: t }));
              const groqMsgs = buildGroqMessages(initMsgs);
              aiText = await callGroq(groqMsgs);
            } catch (err) {
              setAiError(err.message);
              // Fallback to local engine
              aiText = generateInvestigatorResponse(analysis.patterns, []).join('\n\n');
            }

            const aiMsg = {
              id: Date.now() + 100,
              sender: 'ai',
              text: aiText,
              timestamp: new Date(),
              type: 'investigation',
            };
            setMessages(prev => [...prev, aiMsg]);
            setIsTyping(false);
          }, 1000);
        }
      }, delay);
    });
  };

  const handleSendFraudsterResponse = async () => {
    if (!inputText.trim() || isTyping) return;

    const userMsg = {
      id: Date.now(),
      sender: 'fraudster',
      text: inputText,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);

    // Evaluate the response locally
    const evaluation = evaluateResponse(inputText);
    setResponseEvals(prev => [...prev, evaluation]);

    const currentInput = inputText;
    setInputText('');
    setIsTyping(true);
    setAiError(null);

    // Update fraud analysis
    const allConvo = [...messages, userMsg].map(m => m.text).join('\n');
    const analysis = analyzeConversation(allConvo);
    setFraudAnalysis(analysis);

    let aiText;

    try {
      const groqMsgs = buildGroqMessages(messages, currentInput);
      // Add NLP context to help the model
      groqMsgs.push({
        role: 'system',
        content: `[NLP Engine Update] Current risk score: ${analysis.score}/100. Status: ${analysis.status.label}. Scam type: ${analysis.scamType}. Detected patterns: ${analysis.patterns.map(p => p.label).join(', ') || 'none'}. Response legitimacy: ${evaluation.legitimacyScore}%. Red flags in last response: ${evaluation.redFlags.join('; ') || 'none'}. Assessment: ${evaluation.assessment}.`,
      });
      aiText = await callGroq(groqMsgs);
    } catch (err) {
      setAiError(err.message);
      // Fallback to local engine
      aiText = buildLocalResponse(evaluation, analysis, messages);
    }

    // Check if AI produced a verdict
    const verdictMatch = aiText.match(/\b(CONFIRMED FRAUD|LIKELY FRAUD|INCONCLUSIVE)\b/i);
    if (verdictMatch) {
      const avgLegitimacy = [...responseEvals, evaluation].reduce((s, e) => s + e.legitimacyScore, 0) / ([...responseEvals, evaluation].length);
      setOverallAssessment({
        legitimacyScore: Math.round(avgLegitimacy),
        fraudScore: analysis.score,
        verdict: verdictMatch[0].toUpperCase(),
        totalRedFlags: [...responseEvals, evaluation].reduce((s, e) => s + e.redFlags.length, 0),
      });
    }

    const aiMsg = {
      id: Date.now() + 1,
      sender: 'ai',
      text: aiText,
      timestamp: new Date(),
      type: 'investigation',
      evaluation,
    };
    setMessages(prev => [...prev, aiMsg]);
    setIsTyping(false);
  };

  // Local fallback when Groq is not available
  function buildLocalResponse(evaluation, analysis, prevMessages) {
    const aiMessages = prevMessages.filter(m => m.sender === 'ai');
    const questions = generateInvestigatorResponse(analysis.patterns, aiMessages);

    let responseText = '';
    if (evaluation.assessment === 'likely_fraudulent') {
      responseText = `🚨 Your response raises several red flags.\n\n${evaluation.redFlags.join('\n')}\n\n`;
    } else if (evaluation.assessment === 'suspicious') {
      responseText = `⚠️ Your response is not fully convincing.\n\n`;
    }

    if (questions.length > 0) {
      responseText += questions.join('\n\n');
    } else {
      responseText += 'Based on my analysis, I have enough information to make an assessment.';
      const avgLegitimacy = [...responseEvals, evaluation].reduce((s, e) => s + e.legitimacyScore, 0) / ([...responseEvals, evaluation].length);
      setOverallAssessment({
        legitimacyScore: Math.round(avgLegitimacy),
        fraudScore: analysis.score,
        verdict: avgLegitimacy < 30 ? 'CONFIRMED FRAUD' : avgLegitimacy < 60 ? 'LIKELY FRAUD' : 'INCONCLUSIVE',
        totalRedFlags: [...responseEvals, evaluation].reduce((s, e) => s + e.redFlags.length, 0),
      });
    }
    return responseText;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Bot className="w-7 h-7 text-accent-400" />
            AI Fraud Investigator
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Automated AI agent that interrogates suspected fraudsters to verify legitimacy
          </p>
        </div>
        <button onClick={startSession} className="glass-button text-sm flex items-center gap-2">
          {sessionActive ? <RefreshCw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          {sessionActive ? 'New Session' : 'Start Investigation'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Panel */}
        <div className="lg:col-span-2 glass-card flex flex-col" style={{ height: 'calc(100vh - 220px)' }}>
          {/* Chat Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-accent-500/20 border border-accent-500/30 flex items-center justify-center">
                <Bot className="w-4 h-4 text-accent-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white/80">FraudGuard AI Investigator</h3>
                <div className="flex items-center gap-1.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${sessionActive ? 'bg-safe-400 animate-pulse' : 'bg-white/20'}`} />
                  <span className="text-[11px] text-white/30">{sessionActive ? 'Active Investigation' : 'Standby'}</span>
                </div>
              </div>
            </div>
            {fraudAnalysis && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-medium ${
                fraudAnalysis.score >= 71 ? 'bg-danger-500/20 text-danger-400' :
                fraudAnalysis.score >= 31 ? 'bg-warning-500/20 text-warning-400' : 'bg-safe-500/20 text-safe-400'
              }`}>
                <ShieldAlert className="w-3 h-3" />
                Risk: {fraudAnalysis.score}/100
              </div>
            )}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-500/10 border border-accent-500/20 text-[10px] font-medium text-accent-400">
              <Zap className="w-3 h-3" />
              {GROQ_MODEL}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!sessionActive && messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-accent-500/10 border border-accent-500/20 flex items-center justify-center mb-4">
                  <Bot className="w-10 h-10 text-accent-400/50" />
                </div>
                <h3 className="text-lg font-semibold text-white/50">AI Fraud Investigator</h3>
                <p className="text-sm text-white/30 mt-2 max-w-md">
                  Start an investigation session to see the AI agent automatically interrogate a simulated fraudster scenario. You can also type responses as the suspected fraudster to test the AI.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  {['Identity Verification', 'Knowledge Testing', 'Process Validation', 'Pressure Resistance'].map((cap) => (
                    <span key={cap} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs text-white/30">
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex gap-3 ${msg.sender === 'ai' ? '' : 'flex-row-reverse'}`}
                >
                  <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${
                    msg.sender === 'ai'
                      ? 'bg-accent-500/20 border border-accent-500/30'
                      : 'bg-danger-500/20 border border-danger-500/30'
                  }`}>
                    {msg.sender === 'ai'
                      ? <Bot className="w-4 h-4 text-accent-400" />
                      : <User className="w-4 h-4 text-danger-400" />
                    }
                  </div>
                  <div className={`max-w-[75%] ${msg.sender === 'ai' ? '' : 'text-right'}`}>
                    <div className={`inline-block p-3.5 rounded-2xl text-sm leading-relaxed ${
                      msg.sender === 'ai'
                        ? 'bg-accent-500/10 border border-accent-500/20 text-white/80 rounded-tl-md'
                        : 'bg-danger-500/10 border border-danger-500/20 text-white/80 rounded-tr-md'
                    }`}>
                      {msg.text.split('\n').map((line, i) => (
                        <React.Fragment key={i}>
                          {line}
                          {i < msg.text.split('\n').length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 mt-1 px-1">
                      <span className="text-[10px] text-white/20">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {msg.evaluation && (
                        <span className={`text-[10px] font-medium ${
                          msg.evaluation.assessment === 'likely_fraudulent' ? 'text-danger-400' :
                          msg.evaluation.assessment === 'suspicious' ? 'text-warning-400' : 'text-safe-400'
                        }`}>
                          Legitimacy: {msg.evaluation.legitimacyScore}%
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isTyping && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-accent-500/20 border border-accent-500/30 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-accent-400" />
                </div>
                <div className="bg-accent-500/10 border border-accent-500/20 rounded-2xl rounded-tl-md px-4 py-3">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 rounded-full bg-accent-400"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="px-5 py-4 border-t border-white/5">
            <div className="flex gap-3">
              <input
                ref={inputRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendFraudsterResponse()}
                placeholder={sessionActive ? "Type a response as the suspected fraudster..." : "Start an investigation session first..."}
                disabled={!sessionActive || isTyping}
                className="glass-input flex-1 !py-2.5 text-sm disabled:opacity-40"
              />
              <button
                onClick={handleSendFraudsterResponse}
                disabled={!sessionActive || !inputText.trim() || isTyping}
                className="glass-button !px-4 !py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-white/20 mt-2">
              Powered by Groq ({GROQ_MODEL}) — type as the suspected fraudster to test the AI
            </p>
            {aiError && (
              <p className="text-[11px] text-danger-400/80 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Groq error: {aiError} (fell back to local engine)
              </p>
            )}
          </div>
        </div>

        {/* Analysis Sidebar */}
        <div className="space-y-4">
          {/* Investigation Status */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white/70 flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary-400" />
              Investigation Status
            </h3>

            {fraudAnalysis ? (
              <>
                <div className="text-center">
                  <div className={`text-4xl font-bold ${
                    fraudAnalysis.score >= 71 ? 'text-danger-400' :
                    fraudAnalysis.score >= 31 ? 'text-warning-400' : 'text-safe-400'
                  }`}>
                    {fraudAnalysis.score}
                  </div>
                  <div className="text-xs text-white/30 mt-1">Fraud Risk Score</div>
                </div>

                <div className={`p-3 rounded-xl text-center ${
                  fraudAnalysis.status.label === 'FRAUD' ? 'bg-danger-500/10 border border-danger-500/20' :
                  fraudAnalysis.status.label === 'SUSPICIOUS' ? 'bg-warning-500/10 border border-warning-500/20' :
                  'bg-safe-500/10 border border-safe-500/20'
                }`}>
                  <span className={`text-sm font-bold ${
                    fraudAnalysis.status.label === 'FRAUD' ? 'text-danger-400' :
                    fraudAnalysis.status.label === 'SUSPICIOUS' ? 'text-warning-400' : 'text-safe-400'
                  }`}>
                    {fraudAnalysis.status.label}
                  </span>
                  <p className="text-[11px] text-white/30 mt-0.5">{fraudAnalysis.scamType}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/30">Patterns Detected</span>
                    <span className="text-white/60 font-medium">{fraudAnalysis.patterns.length}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-white/30">Intents Classified</span>
                    <span className="text-white/60 font-medium">{fraudAnalysis.intents.length}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-white/30">Responses Evaluated</span>
                    <span className="text-white/60 font-medium">{responseEvals.length}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-4">
                <div className="text-xs text-white/30">No active investigation</div>
              </div>
            )}
          </div>

          {/* Detected Patterns */}
          {fraudAnalysis && fraudAnalysis.patterns.length > 0 && (
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white/70 flex items-center gap-2">
                <Target className="w-4 h-4 text-danger-400" />
                Detected Patterns
              </h3>
              {fraudAnalysis.patterns.map((p, i) => (
                <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.03]">
                  <div className="w-1.5 h-1.5 rounded-full bg-danger-400 flex-shrink-0" />
                  <span className="text-xs text-white/60 flex-1">{p.label}</span>
                  <span className="text-[10px] font-mono text-danger-400">{Math.round(p.confidence)}%</span>
                </div>
              ))}
            </div>
          )}

          {/* Response Evaluations */}
          {responseEvals.length > 0 && (
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white/70 flex items-center gap-2">
                <Brain className="w-4 h-4 text-accent-400" />
                Response Evaluations
              </h3>
              {responseEvals.map((ev, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/[0.03] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-white/40">Response #{i + 1}</span>
                    <span className={`text-xs font-medium ${
                      ev.assessment === 'likely_fraudulent' ? 'text-danger-400' :
                      ev.assessment === 'suspicious' ? 'text-warning-400' : 'text-safe-400'
                    }`}>
                      {ev.legitimacyScore}% legit
                    </span>
                  </div>
                  {ev.redFlags.length > 0 && (
                    <div className="space-y-1">
                      {ev.redFlags.map((flag, j) => (
                        <div key={j} className="flex items-center gap-1.5 text-[11px] text-danger-400/80">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                          {flag}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Final Assessment */}
          {overallAssessment && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 border-danger-500/30 glow-danger space-y-3"
            >
              <h3 className="text-sm font-semibold text-danger-400 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                Final Assessment
              </h3>
              <div className="text-center py-2">
                <div className="text-2xl font-bold text-danger-400">{overallAssessment.verdict}</div>
                <div className="text-xs text-white/30 mt-1">
                  Fraud Score: {overallAssessment.fraudScore} | Legitimacy: {overallAssessment.legitimacyScore}%
                </div>
                <div className="text-xs text-danger-400/80 mt-2">
                  {overallAssessment.totalRedFlags} red flag{overallAssessment.totalRedFlags !== 1 ? 's' : ''} detected
                </div>
              </div>
            </motion.div>
          )}

          {/* How It Works */}
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white/70 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-400" />
              How It Works
            </h3>
            <div className="space-y-2">
              {[
                { step: '1', text: 'AI analyzes incoming suspicious messages' },
                { step: '2', text: 'Scam patterns & intents are detected' },
                { step: '3', text: 'Investigative questions are generated' },
                { step: '4', text: "Fraudster's responses are evaluated" },
                { step: '5', text: 'Final fraud assessment is made' },
              ].map((item) => (
                <div key={item.step} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary-500/20 border border-primary-500/30 flex items-center justify-center text-[10px] font-bold text-primary-400">
                    {item.step}
                  </div>
                  <span className="text-xs text-white/40">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
