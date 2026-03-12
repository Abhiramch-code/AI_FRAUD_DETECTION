import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Search, ChevronRight, Shield, AlertTriangle,
  Phone, MessageSquare, CreditCard, Download, Users,
  Laptop, Briefcase, Link, Brain, Eye, ChevronDown,
  ShieldAlert, ShieldCheck, Zap, Target, CheckCircle2
} from 'lucide-react';

const SCAM_CATEGORIES = [
  {
    id: 'otp',
    title: 'OTP Scam',
    icon: Phone,
    color: 'danger',
    severity: 'Critical',
    description: 'Fraudsters trick victims into sharing One-Time Passwords (OTPs) to gain unauthorized access to bank accounts and digital wallets.',
    howItWorks: [
      'Scammer impersonates bank official or service provider',
      'Claims suspicious activity on victim\'s account',
      'Creates urgency saying account will be blocked',
      'Requests OTP sent to victim\'s phone for "verification"',
      'Uses OTP to authorize unauthorized transactions',
    ],
    redFlags: ['Unsolicited call/message about account issues', 'Urgency to share OTP immediately', 'Claims they need OTP for verification/security', 'Threatens account blocking/closure'],
    prevention: ['Banks NEVER ask for OTP over phone/chat', 'Never share OTP with anyone', 'Hang up and call your bank\'s official number', 'Enable two-factor authentication'],
    exampleMessages: [
      'Dear customer, your account will be blocked. Share OTP to verify.',
      'URGENT: Suspicious transaction detected. Send verification code.',
    ],
    stats: { frequency: 'Very High', avgLoss: '₹15,000-50,000', targetAge: '25-65', channels: ['SMS', 'WhatsApp', 'Phone Call'] },
  },
  {
    id: 'bank_impersonation',
    title: 'Bank Impersonation',
    icon: Shield,
    color: 'warning',
    severity: 'Critical',
    description: 'Scammers pose as bank employees, officers, or managers to extract sensitive financial information from victims.',
    howItWorks: [
      'Scammer poses as bank manager/security officer',
      'Uses official-sounding language and fake employee IDs',
      'References victim\'s bank name or partial account info',
      'Requests card details, CVV, or net banking credentials',
      'May also request KYC re-verification via fake links',
    ],
    redFlags: ['Caller claims to be from your bank\'s fraud/security department', 'Asks for card number, CVV, or PIN', 'Provides a "special" phone number instead of the bank\'s official one', 'Cannot verify basic account information'],
    prevention: ['Verify caller by calling official bank helpline', 'Never share card details over phone', 'Visit branch in person for sensitive requests', 'Check bank app for notifications'],
    exampleMessages: [
      'I am calling from SBI fraud department. Your card is compromised. Share details to block it.',
      'This is HDFC Bank security team. Please verify your card number for safety.',
    ],
    stats: { frequency: 'High', avgLoss: '₹25,000-1,00,000', targetAge: '30-70', channels: ['Phone Call', 'SMS', 'Email'] },
  },
  {
    id: 'payment_fraud',
    title: 'Payment Fraud / UPI Scam',
    icon: CreditCard,
    color: 'danger',
    severity: 'High',
    description: 'Fraudsters manipulate victims into making payments via UPI, bank transfers, or digital wallets under false pretenses.',
    howItWorks: [
      'Scammer contacts victim about fake refund, prize, or service',
      'Sends a UPI collect request disguised as a payment',
      'Victim enters PIN thinking they are receiving money',
      'Money is debited from victim\'s account instead',
      'May also send fake payment screenshots as proof',
    ],
    redFlags: ['Collect request for claimed refund or cashback', 'Pressure to enter UPI PIN to "receive" money', 'Unsolicited payment links from unknown numbers', 'Claims of lottery win requiring processing fee'],
    prevention: ['UPI PIN is only needed to SEND money, never to receive', 'Never approve unknown collect requests', 'Verify payment details in your banking app', 'Report suspicious UPI IDs to your bank'],
    exampleMessages: [
      'Your refund of ₹5,000 is ready. Accept the collect request and enter PIN.',
      'Congratulations! Pay ₹299 processing fee via UPI to claim your prize.',
    ],
    stats: { frequency: 'Very High', avgLoss: '₹5,000-30,000', targetAge: '18-50', channels: ['UPI', 'WhatsApp', 'SMS'] },
  },
  {
    id: 'phishing',
    title: 'Phishing Attack',
    icon: Link,
    color: 'primary',
    severity: 'High',
    description: 'Victims are lured into clicking malicious links that lead to fake websites designed to steal login credentials and personal information.',
    howItWorks: [
      'Scammer sends message with urgent call-to-action',
      'Message contains a shortened or suspicious URL',
      'Link leads to fake website mimicking bank/service',
      'Victim enters login credentials on fake site',
      'Credentials are harvested by the attacker',
    ],
    redFlags: ['Shortened URLs (bit.ly, tinyurl)', 'Slight misspellings in domain names', 'Urgent requests to "update KYC" or "verify account"', 'Links sent via SMS from unknown numbers'],
    prevention: ['Never click links in unsolicited messages', 'Always type your bank\'s URL directly', 'Check for HTTPS and correct domain name', 'Use browser\'s built-in phishing protection'],
    exampleMessages: [
      'Your KYC is expiring. Update now: bit.ly/update-kyc-now',
      'URGENT: Verify your account at www.sbi-secure-login.com',
    ],
    stats: { frequency: 'High', avgLoss: '₹10,000-75,000', targetAge: '20-55', channels: ['SMS', 'Email', 'WhatsApp'] },
  },
  {
    id: 'support_scam',
    title: 'Customer Support Scam',
    icon: Users,
    color: 'accent',
    severity: 'High',
    description: 'Fraudsters pose as customer support representatives to gain trust and extract personal or financial information.',
    howItWorks: [
      'Scammer poses as customer care executive',
      'Claims to resolve a complaint or issue',
      'Provides fake reference/ticket numbers',
      'Requests remote access to device via apps',
      'Takes control and accesses banking apps',
    ],
    redFlags: ['Unsolicited call from "customer support"', 'Request to install remote access tools', 'Claims they need your password "temporarily"', 'Asks for device screen sharing'],
    prevention: ['Only call numbers from official sources', 'Never install apps on stranger\'s request', 'Customer support never needs your password', 'Report suspicious calls to real support'],
    exampleMessages: [
      'This is customer care. Install AnyDesk so we can resolve your complaint remotely.',
      'Share your screen using TeamViewer for verification. Reference: TKT-2026-5678.',
    ],
    stats: { frequency: 'Medium', avgLoss: '₹20,000-2,00,000', targetAge: '35-65', channels: ['Phone Call', 'WhatsApp'] },
  },
  {
    id: 'remote_access',
    title: 'Remote Access Scam',
    icon: Laptop,
    color: 'danger',
    severity: 'Critical',
    description: 'Scammers convince victims to install remote access software, giving them full control over the victim\'s device and access to banking apps.',
    howItWorks: [
      'Scammer contacts victim posing as tech support',
      'Claims to fix a technical or banking issue',
      'Asks victim to install AnyDesk, TeamViewer, etc.',
      'Gains full access to victim\'s phone/computer',
      'Opens banking apps and transfers money',
    ],
    redFlags: ['Request to install AnyDesk, TeamViewer, Quick Support', 'Ask to share 9-digit access code', 'Claims they need to "fix" your phone remotely', 'Urgent request for screen sharing'],
    prevention: ['NEVER install remote access apps on request', 'No legitimate service requires remote access to your phone', 'If asked, hang up and report to bank', 'Keep your apps updated independently'],
    exampleMessages: [
      'Please install AnyDesk and share the code: we need to secure your account.',
      'Download Quick Support app. Our team will fix the error on your device.',
    ],
    stats: { frequency: 'Medium', avgLoss: '₹50,000-5,00,000', targetAge: '40-70', channels: ['Phone Call'] },
  },
  {
    id: 'job_scam',
    title: 'Job / Investment Scam',
    icon: Briefcase,
    color: 'warning',
    severity: 'Medium',
    description: 'Fraudsters lure victims with fake work-from-home opportunities or guaranteed investment returns, requiring upfront payments.',
    howItWorks: [
      'Posts on social media about easy earning opportunities',
      'Promises unrealistic daily income (₹5,000-10,000)',
      'Assigns simple tasks (YouTube likes, Telegram ratings)',
      'Initially pays small amounts to build trust',
      'Then demands larger "investment" or "registration fee"',
    ],
    redFlags: ['Guaranteed income with minimal effort', 'Requirement to pay upfront fees', 'Tasks involving liking/rating content', 'Communication only through Telegram groups'],
    prevention: ['Legitimate jobs don\'t require upfront payment', 'Research company before engaging', 'If it sounds too good to be true, it probably is', 'Never invest money for promised job returns'],
    exampleMessages: [
      'Earn ₹5000 daily! Work from home. Just simple YouTube tasks. Join now!',
      'Invest ₹10,000 and earn 10x returns in 30 days! Guaranteed!',
    ],
    stats: { frequency: 'Very High', avgLoss: '₹5,000-1,00,000', targetAge: '18-35', channels: ['WhatsApp', 'Telegram', 'Instagram'] },
  },
  {
    id: 'emotional',
    title: 'Emotional Manipulation',
    icon: Brain,
    color: 'primary',
    severity: 'Medium',
    description: 'Scammers use psychological tactics like fear, greed, love, or urgency to override victims\' rational thinking.',
    howItWorks: [
      'Scammer identifies emotional vulnerability',
      'Uses fear (legal action), greed (prizes), or love (romance)',
      'Creates artificial urgency to prevent thinking',
      'Victim makes hasty decisions under pressure',
      'Financial or personal information is extracted',
    ],
    redFlags: ['Threats of legal action or arrest', 'Promises of lottery wins or prizes', 'Creating extreme urgency', 'Emotional appeals from strangers'],
    prevention: ['Take time before making financial decisions', 'Verify claims through official/independent channels', 'Never act on fear or greed from unknown contacts', 'Consult trusted friends or family first'],
    exampleMessages: [
      'FIR filed against you. Pay ₹25,000 to settle immediately or face arrest.',
      'CONGRATULATIONS! You won ₹10 Lakhs! Pay ₹2,500 tax to claim.',
    ],
    stats: { frequency: 'High', avgLoss: '₹10,000-50,000', targetAge: '25-70', channels: ['Phone Call', 'SMS', 'WhatsApp'] },
  },
];

const colorMap = {
  danger: { bg: 'bg-danger-500/10', border: 'border-danger-500/20', text: 'text-danger-400', iconBg: 'bg-danger-500/20' },
  warning: { bg: 'bg-warning-500/10', border: 'border-warning-500/20', text: 'text-warning-400', iconBg: 'bg-warning-500/20' },
  primary: { bg: 'bg-primary-500/10', border: 'border-primary-500/20', text: 'text-primary-400', iconBg: 'bg-primary-500/20' },
  accent: { bg: 'bg-accent-500/10', border: 'border-accent-500/20', text: 'text-accent-400', iconBg: 'bg-accent-500/20' },
};

export default function KnowledgeBase() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSection, setExpandedSection] = useState('howItWorks');

  const filtered = SCAM_CATEGORIES.filter(cat =>
    searchQuery === '' ||
    cat.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selected = selectedCategory ? SCAM_CATEGORIES.find(c => c.id === selectedCategory) : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-accent-400" />
            Scam Knowledge Base
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Comprehensive intelligence on scam techniques, patterns, and prevention
          </p>
        </div>
        <div className="text-xs text-white/30 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
          {SCAM_CATEGORIES.length} Scam Categories
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search scam types, techniques, prevention methods..."
          className="glass-input w-full !pl-12 !py-3"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Cards */}
        <div className="lg:col-span-1 space-y-3">
          {filtered.map((cat, i) => {
            const c = colorMap[cat.color] || colorMap.primary;
            const isSelected = selectedCategory === cat.id;
            return (
              <motion.button
                key={cat.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedCategory(cat.id)}
                className={`w-full text-left p-4 rounded-xl transition-all duration-200 border ${
                  isSelected
                    ? `${c.bg} ${c.border} ${c.text}`
                    : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06] hover:border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${c.iconBg} border ${c.border} flex items-center justify-center`}>
                    <cat.icon className={`w-5 h-5 ${c.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white/80">{cat.title}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                        cat.severity === 'Critical' ? 'bg-danger-500/20 text-danger-400' :
                        cat.severity === 'High' ? 'bg-warning-500/20 text-warning-400' : 'bg-primary-500/20 text-primary-400'
                      }`}>
                        {cat.severity}
                      </span>
                    </div>
                    <p className="text-xs text-white/30 mt-0.5 line-clamp-1">{cat.description}</p>
                  </div>
                  <ChevronRight className={`w-4 h-4 flex-shrink-0 transition-transform ${isSelected ? c.text + ' rotate-90' : 'text-white/20'}`} />
                </div>
              </motion.button>
            );
          })}

          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <Search className="w-10 h-10 text-white/10 mx-auto mb-3" />
              <p className="text-sm text-white/30">No matching scam types</p>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {(() => {
                  const c = colorMap[selected.color] || colorMap.primary;
                  return (
                    <>
                      {/* Header Card */}
                      <div className={`glass-card p-6 border ${c.border}`}>
                        <div className="flex items-center gap-4 mb-4">
                          <div className={`w-14 h-14 rounded-2xl ${c.iconBg} border ${c.border} flex items-center justify-center`}>
                            <selected.icon className={`w-7 h-7 ${c.text}`} />
                          </div>
                          <div>
                            <h2 className="text-xl font-bold text-white">{selected.title}</h2>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`text-xs px-2 py-0.5 rounded ${
                                selected.severity === 'Critical' ? 'bg-danger-500/20 text-danger-400' :
                                selected.severity === 'High' ? 'bg-warning-500/20 text-warning-400' : 'bg-primary-500/20 text-primary-400'
                              }`}>
                                {selected.severity} Severity
                              </span>
                              <span className="text-xs text-white/30">Frequency: {selected.stats.frequency}</span>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-white/60 leading-relaxed">{selected.description}</p>

                        {/* Stats */}
                        <div className="grid grid-cols-4 gap-3 mt-5">
                          {[
                            { label: 'Frequency', value: selected.stats.frequency },
                            { label: 'Avg Loss', value: selected.stats.avgLoss },
                            { label: 'Target Age', value: selected.stats.targetAge },
                            { label: 'Channels', value: selected.stats.channels.length },
                          ].map((stat) => (
                            <div key={stat.label} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-center">
                              <div className="text-xs text-white/30">{stat.label}</div>
                              <div className="text-sm font-bold text-white/80 mt-0.5">{stat.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Expandable Sections */}
                      {[
                        { id: 'howItWorks', title: 'How It Works', icon: Zap, items: selected.howItWorks, type: 'numbered' },
                        { id: 'redFlags', title: 'Red Flags to Watch', icon: AlertTriangle, items: selected.redFlags, type: 'bullets' },
                        { id: 'prevention', title: 'Prevention Tips', icon: ShieldCheck, items: selected.prevention, type: 'check' },
                        { id: 'examples', title: 'Example Messages', icon: MessageSquare, items: selected.exampleMessages, type: 'quote' },
                      ].map((section) => (
                        <div key={section.id} className="glass-card overflow-hidden">
                          <button
                            onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
                            className="w-full flex items-center justify-between p-4 hover:bg-white/[0.02] transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <section.icon className={`w-4 h-4 ${c.text}`} />
                              <span className="text-sm font-semibold text-white/70">{section.title}</span>
                              <span className="text-xs text-white/20">{section.items.length} items</span>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-white/30 transition-transform ${expandedSection === section.id ? 'rotate-180' : ''}`} />
                          </button>
                          <AnimatePresence>
                            {expandedSection === section.id && (
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: 'auto' }}
                                exit={{ height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 space-y-2">
                                  {section.items.map((item, i) => (
                                    <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5">
                                      {section.type === 'numbered' && (
                                        <span className={`w-5 h-5 rounded-full ${c.iconBg} border ${c.border} flex items-center justify-center text-[10px] font-bold ${c.text} flex-shrink-0 mt-0.5`}>
                                          {i + 1}
                                        </span>
                                      )}
                                      {section.type === 'bullets' && (
                                        <AlertTriangle className="w-4 h-4 text-warning-400 flex-shrink-0 mt-0.5" />
                                      )}
                                      {section.type === 'check' && (
                                        <CheckCircle2 className="w-4 h-4 text-safe-400 flex-shrink-0 mt-0.5" />
                                      )}
                                      {section.type === 'quote' && (
                                        <MessageSquare className="w-4 h-4 text-danger-400 flex-shrink-0 mt-0.5" />
                                      )}
                                      <span className={`text-sm ${section.type === 'quote' ? 'text-danger-400/70 italic font-mono text-xs' : 'text-white/60'}`}>
                                        {section.type === 'quote' ? `"${item}"` : item}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}

                      {/* Channels Used */}
                      <div className="glass-card p-4">
                        <h4 className="text-sm font-semibold text-white/70 mb-3">Common Channels</h4>
                        <div className="flex flex-wrap gap-2">
                          {selected.stats.channels.map((ch) => (
                            <span key={ch} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs text-white/50 font-medium">
                              {ch}
                            </span>
                          ))}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-16 flex flex-col items-center justify-center text-center"
              >
                <div className="w-20 h-20 rounded-2xl bg-accent-500/10 border border-accent-500/20 flex items-center justify-center mb-4">
                  <BookOpen className="w-10 h-10 text-accent-400/50" />
                </div>
                <h3 className="text-lg font-semibold text-white/50">Select a Scam Category</h3>
                <p className="text-sm text-white/30 mt-2 max-w-sm">
                  Choose a scam type from the list to view detailed information about how it works, red flags, and prevention tips.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
