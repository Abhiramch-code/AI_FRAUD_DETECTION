// ============================================================================
// FraudGuard AI - Fraud Detection Engine
// Core NLP-based conversation analysis, scam pattern detection, and risk scoring
// ============================================================================

// ---- Scam Pattern Definitions ----
const SCAM_PATTERNS = {
  otp_request: {
    keywords: ['otp', 'one time password', 'verification code', 'security code', 'pin number', 'share otp', 'send otp', 'tell otp', 'give otp', 'enter otp', 'provide otp', 'otp is', '6 digit code', '4 digit pin', 'authentication code'],
    weight: 30,
    label: 'OTP Request',
    description: 'Requesting one-time passwords or verification codes',
    category: 'credential_theft',
  },
  urgency_language: {
    keywords: ['immediately', 'urgent', 'right now', 'hurry', 'quickly', 'asap', 'time is running out', 'last chance', 'act now', 'within 24 hours', 'expires soon', 'limited time', 'don\'t delay', 'before it\'s too late', 'account will be blocked', 'account suspended', 'will be closed', 'will be locked', 'deactivated'],
    weight: 20,
    label: 'Urgency Language',
    description: 'Creating artificial time pressure to force quick decisions',
    category: 'pressure_tactics',
  },
  bank_impersonation: {
    keywords: ['bank manager', 'bank officer', 'rbi', 'reserve bank', 'central bank', 'bank security', 'bank team', 'official bank', 'bank representative', 'calling from bank', 'from sbi', 'from hdfc', 'from icici', 'from axis', 'from your bank', 'bank headquarters', 'compliance department', 'fraud department'],
    weight: 25,
    label: 'Bank Impersonation',
    description: 'Pretending to represent a banking institution',
    category: 'impersonation',
  },
  emotional_manipulation: {
    keywords: ['congratulations', 'you won', 'you have won', 'lottery', 'prize money', 'won a prize', 'lucky winner', 'specially selected', 'been selected', 'been chosen', 'claim your reward', 'claim reward', 'free gift', 'free money', 'claim bonus', 'cashback offer', 'you are in danger', 'account at risk', 'legal action', 'police complaint', 'arrest warrant', 'warrant against', 'court notice', 'legal notice', 'fir filed', 'case filed against'],
    weight: 20,
    label: 'Emotional Manipulation',
    description: 'Using fear, greed, or excitement to manipulate behavior',
    category: 'social_engineering',
  },
  payment_request: {
    keywords: ['transfer money', 'send money', 'pay now', 'make payment', 'upi', 'google pay', 'phonepe', 'paytm', 'neft', 'rtgs', 'imps', 'wire transfer', 'bank transfer', 'processing fee', 'service charge', 'registration fee', 'advance payment', 'security deposit', 'pay to activate', 'refund processing'],
    weight: 25,
    label: 'Payment Request',
    description: 'Requesting financial transactions or payments',
    category: 'financial_fraud',
  },
  sensitive_info_request: {
    keywords: ['credit card number', 'debit card', 'card number', 'cvv', 'expiry date', 'card details', 'bank account number', 'ifsc code', 'pan card', 'aadhaar', 'aadhar', 'social security', 'ssn', 'password', 'login details', 'net banking', 'mobile banking password', 'mother maiden name', 'date of birth', 'full name and address'],
    weight: 30,
    label: 'Sensitive Info Request',
    description: 'Requesting personally identifiable or financial information',
    category: 'credential_theft',
  },
  link_sharing: {
    keywords: ['click here', 'click this link', 'click below', 'visit this', 'open this link', 'download app', 'install app', 'bit.ly', 'tinyurl', 'short link', 'verify here', 'update here', 'form fill', 'kyc update', 'kyc link', 'pan update link', 'aadhaar link'],
    weight: 15,
    label: 'Suspicious Link Sharing',
    description: 'Sharing potentially malicious links or asking to install apps',
    category: 'phishing',
  },
  customer_support_scam: {
    keywords: ['customer care', 'customer support', 'helpline', 'toll free', 'complaint number', 'ticket number', 'escalation', 'senior manager', 'supervisor', 'technical team', 'resolution team', 'we are calling from', 'reference number', 'case number'],
    weight: 15,
    label: 'Customer Support Scam',
    description: 'Impersonating customer support or technical support',
    category: 'impersonation',
  },
  remote_access: {
    keywords: ['anydesk', 'teamviewer', 'remote access', 'screen share', 'share screen', 'download teamviewer', 'install anydesk', 'quick support', 'remote desktop', 'give access to phone', 'allow access'],
    weight: 30,
    label: 'Remote Access Request',
    description: 'Requesting remote access to devices',
    category: 'credential_theft',
  },
  job_scam: {
    keywords: ['work from home', 'earn money online', 'daily income', 'easy money', 'part time job', 'no investment', 'guaranteed income', 'join our team', 'youtube likes', 'telegram task', 'rating task', 'booking task'],
    weight: 20,
    label: 'Job/Investment Scam',
    description: 'Offering fake jobs or investment opportunities',
    category: 'financial_fraud',
  }
};

// ---- Intent Classification ----
const INTENTS = {
  request_credentials: { patterns: ['share', 'give', 'tell', 'send', 'provide', 'enter', 'sharing', 'giving', 'sending', 'providing'], contexts: ['otp', 'password', 'pin', 'code', 'card', 'cvv', 'account', 'details', 'credentials'], score: 25 },
  create_urgency: { patterns: ['immediately', 'now', 'hurry', 'quick', 'quickly', 'fast', 'urgent', 'urgently', 'asap', 'block', 'blocked', 'suspend', 'suspended', 'close', 'closed', 'deactivate', 'deactivated'], contexts: ['account', 'bank', 'service', 'access', 'card', 'login'], score: 15 },
  impersonate_authority: { patterns: ['i am', 'this is', 'calling from', 'we are from', 'department', 'officer', 'manager', 'executive', 'representative'], contexts: ['bank', 'police', 'government', 'rbi', 'tax', 'court', 'customs'], score: 20 },
  solicit_payment: { patterns: ['transfer', 'pay', 'send', 'deposit', 'payment', 'paying'], contexts: ['money', 'amount', 'fee', 'charge', 'rs', 'rupees', 'inr', 'usd'], score: 20 },
  phishing_attempt: { patterns: ['click', 'visit', 'open', 'download', 'install', 'verify', 'update'], contexts: ['link', 'url', 'app', 'website', 'form', 'portal', 'page'], score: 15 },
};

// ---- Analysis Functions ----

/**
 * Preprocess text for analysis — gentle normalization preserving signal characters
 */
function preprocessText(text) {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Match a keyword in text with word-boundary awareness to prevent substring false matches
 */
function matchKeyword(text, keyword) {
  if (keyword.includes(' ')) {
    return text.includes(keyword);
  }
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`).test(text);
}

/**
 * Check if a keyword occurrence is preceded by negation (e.g., "don't share otp")
 */
function isNegated(text, keyword) {
  const negators = ["don't", "dont", "do not", "never", "not to", "no need to", "avoid sharing", "beware of", "warning about"];
  const idx = text.indexOf(keyword);
  if (idx === -1) return false;
  const prefix = text.substring(Math.max(0, idx - 50), idx);
  return negators.some(neg => prefix.includes(neg));
}

/**
 * Detect scam patterns in text with word-boundary matching and negation awareness
 */
function detectPatterns(text) {
  const processed = preprocessText(text);
  const detected = [];

  for (const [patternId, pattern] of Object.entries(SCAM_PATTERNS)) {
    const matchedKeywords = pattern.keywords.filter(kw => matchKeyword(processed, kw));

    if (matchedKeywords.length > 0) {
      // Reduce confidence for negated matches
      const nonNegatedCount = matchedKeywords.filter(kw => !isNegated(processed, kw)).length;
      const negatedCount = matchedKeywords.length - nonNegatedCount;

      // Skip pattern entirely if all matches are negated and few in number
      if (nonNegatedCount === 0 && matchedKeywords.length <= 2) continue;

      // Effective matches: negated ones count at 20%
      const effectiveMatches = nonNegatedCount + negatedCount * 0.2;
      const confidence = Math.min(100, (effectiveMatches / pattern.keywords.length) * 100 + effectiveMatches * 15);

      detected.push({
        id: patternId,
        label: pattern.label,
        description: pattern.description,
        category: pattern.category,
        weight: pattern.weight,
        matchedKeywords,
        matchCount: matchedKeywords.length,
        confidence: Math.round(confidence),
      });
    }
  }

  return detected.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Classify intents from conversation with proximity-based matching
 */
function classifyIntents(text) {
  const processed = preprocessText(text);
  const words = processed.split(/\s+/);
  const detectedIntents = [];

  for (const [intentId, intent] of Object.entries(INTENTS)) {
    const patternIndices = [];
    const contextIndices = [];

    words.forEach((word, idx) => {
      // Check pattern matches
      for (const p of intent.patterns) {
        if (p.includes(' ')) {
          const phraseWords = p.split(' ');
          if (words.slice(idx, idx + phraseWords.length).join(' ') === p) {
            patternIndices.push(idx);
            break;
          }
        } else if (word === p || (p.length >= 4 && word.startsWith(p))) {
          patternIndices.push(idx);
          break;
        }
      }
      // Check context matches
      for (const c of intent.contexts) {
        if (word === c || (c.length >= 4 && word.startsWith(c))) {
          contextIndices.push(idx);
          break;
        }
      }
    });

    // Require proximity: pattern and context word within 12 words of each other
    let closeEnough = false;
    for (const pi of patternIndices) {
      for (const ci of contextIndices) {
        if (Math.abs(pi - ci) <= 12) {
          closeEnough = true;
          break;
        }
      }
      if (closeEnough) break;
    }

    if (closeEnough) {
      detectedIntents.push({
        id: intentId,
        score: intent.score,
        label: intentId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      });
    }
  }

  return detectedIntents;
}

/**
 * Analyze conversation behavior patterns
 */
function analyzeBehavior(text) {
  const processed = preprocessText(text);
  const signals = [];

  // Check for excessive punctuation (excitement/urgency)
  const exclamationCount = (text.match(/!/g) || []).length;
  if (exclamationCount > 3) {
    signals.push({ type: 'excessive_punctuation', description: 'Excessive use of exclamation marks suggests urgency manipulation', severity: 'medium' });
  }

  // Check for ALL CAPS usage
  const capsWords = text.split(/\s+/).filter(w => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w));
  if (capsWords.length > 2) {
    signals.push({ type: 'caps_usage', description: 'Multiple words in CAPS suggest intimidation tactics', severity: 'medium' });
  }

  // Check for phone numbers
  const phonePattern = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  if (phonePattern.test(text)) {
    signals.push({ type: 'phone_number', description: 'Contains phone number — possible callback scam', severity: 'low' });
  }

  // Check for URLs
  const urlPattern = /(https?:\/\/|www\.)\S+/gi;
  if (urlPattern.test(text)) {
    signals.push({ type: 'contains_url', description: 'Contains URLs that could be phishing links', severity: 'high' });
  }

  // Check for monetary amounts
  const moneyPattern = /(?:rs\.?|inr|₹|\$|usd)\s*\d+|(\d+)\s*(?:rupees?|dollars?|rs)/gi;
  if (moneyPattern.test(text)) {
    signals.push({ type: 'monetary_amount', description: 'References specific monetary amounts', severity: 'medium' });
  }

  // Check message length and repetition patterns
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length > 1) {
    const urgentSentences = sentences.filter(s => 
      /\b(?:immediately|urgent|now|hurry|quick|fast|block|suspend|close)\b/i.test(s)
    );
    if (urgentSentences.length / sentences.length > 0.3) {
      signals.push({ type: 'urgency_density', description: 'High density of urgency language throughout message', severity: 'high' });
    }
  }

  return signals;
}

/**
 * Calculate comprehensive fraud risk score (0-100)
 */
function calculateRiskScore(patterns, intents, behaviorSignals) {
  let score = 0;

  // Pattern-based scoring (max 55 points)
  const patternScore = patterns.reduce((sum, p) => sum + p.weight * (p.confidence / 100), 0);
  score += Math.min(55, patternScore);

  // Intent-based scoring (max 30 points)
  const intentScore = intents.reduce((sum, i) => sum + i.score, 0);
  score += Math.min(30, intentScore);

  // Behavior-based scoring (max 20 points)
  const behaviorScoreMap = { high: 8, medium: 5, low: 2 };
  const behaviorScore = behaviorSignals.reduce((sum, s) => sum + (behaviorScoreMap[s.severity] || 0), 0);
  score += Math.min(20, behaviorScore);

  // Pattern combination bonus — multiple fraud categories = stronger signal
  const categories = [...new Set(patterns.map(p => p.category))];
  if (categories.length >= 4) score = Math.min(100, score + 15);
  else if (categories.length >= 3) score = Math.min(100, score + 10);
  else if (categories.length >= 2) score = Math.min(100, score + 5);

  return Math.min(100, Math.round(score));
}

/**
 * Determine fraud status from score
 */
function getStatus(score) {
  if (score >= 71) return { label: 'FRAUD', color: 'danger', level: 'critical' };
  if (score >= 31) return { label: 'SUSPICIOUS', color: 'warning', level: 'elevated' };
  return { label: 'SAFE', color: 'safe', level: 'low' };
}

/**
 * Determine scam type from detected patterns
 */
function getScamType(patterns) {
  if (patterns.length === 0) return 'None Detected';
  
  const typeMap = {
    otp_request: 'OTP Scam',
    bank_impersonation: 'Bank Impersonation Scam',
    payment_request: 'Payment Fraud',
    sensitive_info_request: 'Credential Theft',
    customer_support_scam: 'Support Scam',
    remote_access: 'Remote Access Scam',
    job_scam: 'Job/Investment Scam',
    link_sharing: 'Phishing Attack',
    urgency_language: 'Pressure Scam',
    emotional_manipulation: 'Social Engineering',
  };

  return typeMap[patterns[0].id] || 'Unknown Scam Type';
}

/**
 * Generate explanation for why the conversation was flagged
 */
function generateExplanation(patterns, intents, behaviorSignals, score) {
  const explanations = [];

  patterns.forEach(p => {
    explanations.push({
      signal: p.label,
      detail: p.description,
      evidence: `Matched keywords: ${p.matchedKeywords.join(', ')}`,
      severity: p.weight >= 25 ? 'critical' : p.weight >= 20 ? 'high' : 'medium',
      impact: `+${Math.round(p.weight * (p.confidence / 100))} risk points`,
    });
  });

  intents.forEach(i => {
    explanations.push({
      signal: `Intent: ${i.label}`,
      detail: `Detected intent to ${i.id.replace(/_/g, ' ')}`,
      evidence: 'Pattern-context match in conversation',
      severity: i.score >= 20 ? 'high' : 'medium',
      impact: `+${i.score} risk points`,
    });
  });

  behaviorSignals.forEach(s => {
    explanations.push({
      signal: `Behavior: ${s.type.replace(/_/g, ' ')}`,
      detail: s.description,
      evidence: 'Behavioral analysis',
      severity: s.severity,
      impact: 'Contributing factor',
    });
  });

  return explanations;
}

/**
 * Generate a fraud alert message
 */
function generateAlert(status, scamType, score, topPatterns) {
  if (status.level === 'low') return null;

  const alerts = {
    critical: {
      title: '⛔ CRITICAL FRAUD ALERT',
      message: `This conversation shows strong signs of a ${scamType}. Risk Score: ${score}/100.`,
      advice: 'Do NOT share any personal information, OTPs, passwords, or make any payments. Block this contact immediately and report to your bank.',
      actions: ['Block Contact', 'Report to Bank', 'File Cyber Crime Report'],
    },
    elevated: {
      title: '⚠️ SUSPICIOUS ACTIVITY WARNING',
      message: `This conversation exhibits suspicious patterns consistent with ${scamType}. Risk Score: ${score}/100.`,
      advice: 'Exercise extreme caution. Verify the sender\'s identity through official channels before sharing any information.',
      actions: ['Verify Identity', 'Contact Official Support', 'Monitor Closely'],
    },
  };

  return alerts[status.level] || null;
}

// ---- Main Analysis Function ----

/**
 * Perform complete conversation analysis
 * @param {string} text - The conversation text to analyze
 * @returns {object} Complete analysis result
 */
export function analyzeConversation(text) {
  if (!text || text.trim().length === 0) {
    return {
      score: 0,
      status: getStatus(0),
      scamType: 'None',
      patterns: [],
      intents: [],
      behaviorSignals: [],
      explanations: [],
      alert: null,
      timestamp: new Date().toISOString(),
    };
  }

  const patterns = detectPatterns(text);
  const intents = classifyIntents(text);
  const behaviorSignals = analyzeBehavior(text);
  const score = calculateRiskScore(patterns, intents, behaviorSignals);
  const status = getStatus(score);
  const scamType = getScamType(patterns);
  const explanations = generateExplanation(patterns, intents, behaviorSignals, score);
  const alert = generateAlert(status, scamType, score, patterns);

  return {
    score,
    status,
    scamType,
    patterns,
    intents,
    behaviorSignals,
    explanations,
    alert,
    timestamp: new Date().toISOString(),
    metadata: {
      textLength: text.length,
      wordCount: text.split(/\s+/).length,
      patternCount: patterns.length,
      intentCount: intents.length,
      signalCount: behaviorSignals.length,
      categories: [...new Set(patterns.map(p => p.category))],
    }
  };
}

// ---- AI Investigator Engine ----

const INVESTIGATOR_QUESTIONS = {
  identity_verification: [
    "Can you please provide your full name and employee ID?",
    "Which specific branch or department are you calling from?",
    "What is your official bank email address?",
    "Can you provide your direct office phone number for verification?",
    "What is the name of your branch manager?",
  ],
  knowledge_test: [
    "Can you tell me the last 4 digits of my account number?",
    "What was my last transaction amount?",
    "When was my account opened?",
    "What is the registered nominee on my account?",
    "Can you confirm my registered address?",
  ],
  process_verification: [
    "Can you explain why this needs to be done over chat instead of at the branch?",
    "What is the official reference number for this request?",
    "Can you send this request through the official bank app notification?",
    "Why wasn't I notified through the official bank email?",
    "Can I verify this by calling the number on my bank card?",
  ],
  pressure_resistance: [
    "I need some time to verify this. Can I call back?",
    "I'd like to visit the branch in person to handle this.",
    "Let me check with my bank's official helpline first.",
    "I don't feel comfortable sharing this over chat. What alternatives do I have?",
    "Can you provide a written confirmation on bank letterhead?",
  ],
};

/**
 * Generate investigative response based on detected patterns
 */
export function generateInvestigatorResponse(patterns, conversationHistory = []) {
  const usedQuestions = new Set(conversationHistory.map(m => m.text));
  const responses = [];

  // Determine which question categories to use based on detected patterns
  const patternCategories = patterns.map(p => p.category);
  
  if (patternCategories.includes('impersonation') || patternCategories.includes('credential_theft')) {
    const available = INVESTIGATOR_QUESTIONS.identity_verification.filter(q => !usedQuestions.has(q));
    if (available.length > 0) responses.push(available[0]);
  }

  if (patternCategories.includes('credential_theft') || patternCategories.includes('financial_fraud')) {
    const available = INVESTIGATOR_QUESTIONS.knowledge_test.filter(q => !usedQuestions.has(q));
    if (available.length > 0) responses.push(available[0]);
  }

  if (patternCategories.includes('phishing') || patternCategories.includes('social_engineering')) {
    const available = INVESTIGATOR_QUESTIONS.process_verification.filter(q => !usedQuestions.has(q));
    if (available.length > 0) responses.push(available[0]);
  }

  if (patternCategories.includes('pressure_tactics')) {
    const available = INVESTIGATOR_QUESTIONS.pressure_resistance.filter(q => !usedQuestions.has(q));
    if (available.length > 0) responses.push(available[0]);
  }

  // Fallback: use process verification if no specific patterns
  if (responses.length === 0) {
    const allQuestions = Object.values(INVESTIGATOR_QUESTIONS).flat().filter(q => !usedQuestions.has(q));
    if (allQuestions.length > 0) responses.push(allQuestions[0]);
  }

  return responses.slice(0, 2); // Return up to 2 questions
}

/**
 * Evaluate a suspected fraudster's response
 */
export function evaluateResponse(response) {
  const processed = preprocessText(response);
  const redFlags = [];
  let legitimacyScore = 50; // Start neutral

  // Check for evasion
  const evasivePatterns = ['not important', 'doesn\'t matter', 'i can\'t', 'that\'s confidential', 'just tell me', 'just share', 'just give', 'no time', 'don\'t worry', 'trust me', 'i am authorized'];
  evasivePatterns.forEach(p => {
    if (processed.includes(p)) {
      redFlags.push(`Evasive response: "${p}"`);
      legitimacyScore -= 15;
    }
  });

  // Check for continued pressure
  const pressurePatterns = ['immediately', 'urgent', 'now', 'block', 'suspend', 'hurry'];
  pressurePatterns.forEach(p => {
    if (processed.includes(p)) {
      redFlags.push(`Continued pressure: "${p}"`);
      legitimacyScore -= 10;
    }
  });

  // Check for specific verifiable information (positive signal)
  const verifiablePatterns = /\b(emp|id|ref|branch|department)\s*[:#]?\s*\w{3,}/i;
  if (verifiablePatterns.test(response)) {
    legitimacyScore += 10;
  }

  // Check if they provide an email
  const emailPattern = /\b[\w.-]+@[\w.-]+\.\w{2,}\b/;
  if (emailPattern.test(response)) {
    legitimacyScore += 5;
    // Check if it's a suspicious email domain
    const suspiciousdomains = ['gmail', 'yahoo', 'hotmail', 'outlook', 'rediffmail'];
    if (suspiciousdomains.some(d => processed.includes(d))) {
      redFlags.push('Uses personal email domain instead of official bank domain');
      legitimacyScore -= 20;
    }
  }

  return {
    legitimacyScore: Math.max(0, Math.min(100, legitimacyScore)),
    redFlags,
    assessment: legitimacyScore > 60 ? 'potentially_legitimate' : legitimacyScore > 30 ? 'suspicious' : 'likely_fraudulent',
  };
}

// ---- Sample Data Generation ----
export function generateSampleAlerts() {
  return [
    { id: 'FG-2026-001', userId: 'USR-4821', scamType: 'OTP Scam', riskScore: 95, status: 'FRAUD', timestamp: '2026-03-05T10:23:00Z', channel: 'SMS', summary: 'Fraudster impersonated SBI bank, requested OTP for "account verification"' },
    { id: 'FG-2026-002', userId: 'USR-7293', scamType: 'Bank Impersonation', riskScore: 88, status: 'FRAUD', timestamp: '2026-03-05T09:45:00Z', channel: 'WhatsApp', summary: 'Claimed to be HDFC bank officer, requested card details for "security update"' },
    { id: 'FG-2026-003', userId: 'USR-1547', scamType: 'Payment Fraud', riskScore: 72, status: 'FRAUD', timestamp: '2026-03-05T08:15:00Z', channel: 'SMS', summary: 'Lottery win notification requiring processing fee payment' },
    { id: 'FG-2026-004', userId: 'USR-3892', scamType: 'Support Scam', riskScore: 65, status: 'SUSPICIOUS', timestamp: '2026-03-04T23:30:00Z', channel: 'Phone Call', summary: 'Fake customer support requesting remote access via AnyDesk' },
    { id: 'FG-2026-005', userId: 'USR-5614', scamType: 'Job Scam', riskScore: 58, status: 'SUSPICIOUS', timestamp: '2026-03-04T20:00:00Z', channel: 'Telegram', summary: 'Work-from-home offer promising daily income of Rs 5000' },
    { id: 'FG-2026-006', userId: 'USR-9183', scamType: 'Phishing', riskScore: 82, status: 'FRAUD', timestamp: '2026-03-04T18:45:00Z', channel: 'Email', summary: 'Fake KYC update link leading to credential harvesting page' },
    { id: 'FG-2026-007', userId: 'USR-2456', scamType: 'UPI Scam', riskScore: 91, status: 'FRAUD', timestamp: '2026-03-04T16:20:00Z', channel: 'WhatsApp', summary: 'Sent collect request disguised as refund, demanded UPI PIN' },
    { id: 'FG-2026-008', userId: 'USR-6734', scamType: 'Investment Scam', riskScore: 45, status: 'SUSPICIOUS', timestamp: '2026-03-04T14:00:00Z', channel: 'Telegram', summary: 'Crypto investment group promising 10x returns' },
    { id: 'FG-2026-009', userId: 'USR-8912', scamType: 'OTP Scam', riskScore: 97, status: 'FRAUD', timestamp: '2026-03-04T11:30:00Z', channel: 'SMS', summary: 'Impersonated Paytm support, urgently requested OTP to "stop unauthorized transaction"' },
    { id: 'FG-2026-010', userId: 'USR-3421', scamType: 'Remote Access', riskScore: 78, status: 'FRAUD', timestamp: '2026-03-04T09:00:00Z', channel: 'Phone Call', summary: 'Posed as tech support, requested TeamViewer installation' },
  ];
}

export function generateDashboardStats() {
  return {
    totalAnalyzed: 12847,
    fraudDetected: 1923,
    suspicious: 3241,
    safeConversations: 7683,
    fraudRate: 14.97,
    avgRiskScore: 42.3,
    activeInvestigations: 23,
    alertsToday: 47,
    scamDistribution: [
      { type: 'OTP Scam', count: 487, percentage: 25.3 },
      { type: 'Bank Impersonation', count: 362, percentage: 18.8 },
      { type: 'Payment Fraud', count: 298, percentage: 15.5 },
      { type: 'Phishing', count: 251, percentage: 13.0 },
      { type: 'Support Scam', count: 194, percentage: 10.1 },
      { type: 'Job/Investment Scam', count: 176, percentage: 9.2 },
      { type: 'Remote Access', count: 98, percentage: 5.1 },
      { type: 'Other', count: 57, percentage: 3.0 },
    ],
    riskDistribution: [
      { range: '0-10', count: 3842 },
      { range: '11-20', count: 2156 },
      { range: '21-30', count: 1685 },
      { range: '31-40', count: 1243 },
      { range: '41-50', count: 987 },
      { range: '51-60', count: 654 },
      { range: '61-70', count: 357 },
      { range: '71-80', count: 523 },
      { range: '81-90', count: 768 },
      { range: '91-100', count: 632 },
    ],
    trendData: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      fraud: [120, 145, 189, 167, 201, 234, 198, 256, 223, 278, 312, 350],
      suspicious: [230, 267, 298, 312, 345, 389, 356, 401, 378, 423, 467, 489],
      safe: [580, 612, 645, 678, 701, 723, 756, 789, 801, 834, 867, 890],
    },
    keywordFrequency: [
      { keyword: 'OTP', count: 1245 },
      { keyword: 'urgent', count: 987 },
      { keyword: 'bank', count: 876 },
      { keyword: 'account blocked', count: 654 },
      { keyword: 'verify', count: 543 },
      { keyword: 'click link', count: 432 },
      { keyword: 'transfer', count: 398 },
      { keyword: 'customer care', count: 321 },
      { keyword: 'password', count: 287 },
      { keyword: 'prize', count: 234 },
    ],
  };
}

export const SAMPLE_CONVERSATIONS = [
  {
    title: 'OTP Scam - Bank Impersonation',
    text: `Dear Customer, this is an URGENT message from SBI Bank Security Department. We have detected unauthorized activity on your account. Your account will be BLOCKED within 24 hours if you don't verify immediately!

Please share your OTP that you will receive on your registered mobile number. This is required for account verification and to prevent unauthorized transactions.

Also provide your ATM card number and CVV for cross-verification. Time is running out! Act now or your account will be permanently suspended.

Call us immediately at 9876543210 for quick resolution. Don't delay!`,
  },
  {
    title: 'Investment/Job Scam',
    text: `Congratulations! You've been selected for an exclusive work from home opportunity. Earn Rs 5000-10000 daily with just 1-2 hours of work!

No investment required. Just simple tasks like YouTube video likes and Telegram channel ratings. Join our team of 50,000+ earners!

To get started, click this link: bit.ly/easy-earning-2026 and register with your details. Pay a one-time registration fee of Rs 500 to activate your account. Send money to our UPI: earnings@paytm

Don't miss this limited time offer! Only 10 positions remaining. Hurry!`,
  },
  {
    title: 'Customer Support Scam',
    text: `This is calling from your bank's customer care department. Reference number: TXN-2026-45678.

We noticed a suspicious transaction of Rs 49,999 from your account. To block this transaction immediately, we need to verify your identity.

Please install AnyDesk app on your phone and share the 9-digit code with me. This will help our technical team to remotely secure your account.

Also share your net banking password temporarily so we can reset it for security. This is urgent - the transaction is being processed right now!

I am Senior Manager Rajesh Kumar, Employee ID: BNK-4567. Trust me, this is for your safety.`,
  },
  {
    title: 'Safe - Normal Conversation',
    text: `Hey, are you coming to the meeting tomorrow at 3 PM? We need to discuss the project timeline.

Also, I've shared the updated documents on the shared drive. Let me know if you need any changes.

The client wants the presentation ready by Friday. I think we should schedule a team call to align on the deliverables.

Have a great evening!`,
  },
];

// ---- Transaction Gateway Engine ----

/**
 * Payment application sources that send transactions simultaneously
 */
export const PAYMENT_APPS = {
  phonepe:   { id: 'phonepe',   name: 'PhonePe',     color: '#5F259F', textColor: 'text-purple-400', bgColor: 'bg-purple-500/15', borderColor: 'border-purple-500/25' },
  gpay:      { id: 'gpay',      name: 'Google Pay',   color: '#4285F4', textColor: 'text-blue-400',   bgColor: 'bg-blue-500/15',   borderColor: 'border-blue-500/25' },
  paytm:     { id: 'paytm',     name: 'Paytm',        color: '#00BAF2', textColor: 'text-cyan-400',   bgColor: 'bg-cyan-500/15',   borderColor: 'border-cyan-500/25' },
  cred:      { id: 'cred',      name: 'CRED',         color: '#E8E8E8', textColor: 'text-white/80',   bgColor: 'bg-white/10',      borderColor: 'border-white/20' },
  amazonpay: { id: 'amazonpay', name: 'Amazon Pay',   color: '#FF9900', textColor: 'text-amber-400',  bgColor: 'bg-amber-500/15',  borderColor: 'border-amber-500/25' },
  bhim:      { id: 'bhim',      name: 'BHIM UPI',     color: '#00C853', textColor: 'text-green-400',  bgColor: 'bg-green-500/15',  borderColor: 'border-green-500/25' },
  mobikwik:  { id: 'mobikwik',  name: 'MobiKwik',     color: '#E91E63', textColor: 'text-pink-400',   bgColor: 'bg-pink-500/15',   borderColor: 'border-pink-500/25' },
  neft:      { id: 'neft',      name: 'NEFT Transfer', color: '#607D8B', textColor: 'text-slate-400', bgColor: 'bg-slate-500/15',  borderColor: 'border-slate-500/25' },
};

const PAYMENT_APP_LIST = Object.values(PAYMENT_APPS);

/**
 * Transaction decision states
 */
const TX_DECISION = {
  APPROVED: 'APPROVED',
  TERMINATED: 'TERMINATED',
  HELD_FOR_REVIEW: 'HELD_FOR_REVIEW',
};

/**
 * Process a transaction through the fraud detection pipeline.
 * The transaction proceeds ONLY if fraud is NOT detected.
 */
export function processTransaction(transaction, conversationText) {
  const analysis = analyzeConversation(conversationText);
  const timestamp = new Date().toISOString();

  if (analysis.score >= 71) {
    return {
      decision: TX_DECISION.TERMINATED,
      transaction: { ...transaction, status: 'TERMINATED' },
      reason: `Transaction terminated — fraud detected (Risk Score: ${analysis.score}/100). Scam type: ${analysis.scamType}.`,
      advice: 'This transaction has been blocked to protect your account. Do NOT share any personal information, OTPs, or passwords with this contact. Report this incident to your bank immediately.',
      analysis,
      timestamp,
      actions: ['Block Contact', 'Report to Bank', 'File Cyber Crime Report'],
    };
  }

  if (analysis.score >= 31) {
    return {
      decision: TX_DECISION.HELD_FOR_REVIEW,
      transaction: { ...transaction, status: 'HELD_FOR_REVIEW' },
      reason: `Transaction held for review — suspicious activity detected (Risk Score: ${analysis.score}/100). Potential scam type: ${analysis.scamType}.`,
      advice: 'This transaction has been paused for additional verification. Please verify the recipient through official channels before proceeding.',
      analysis,
      timestamp,
      actions: ['Verify Recipient', 'Contact Bank', 'Cancel Transaction'],
    };
  }

  return {
    decision: TX_DECISION.APPROVED,
    transaction: { ...transaction, status: 'APPROVED' },
    reason: `Transaction approved — no fraud indicators detected (Risk Score: ${analysis.score}/100).`,
    advice: 'This transaction appears safe. Always stay vigilant and never share sensitive information over chat.',
    analysis,
    timestamp,
    actions: ['View Receipt'],
  };
}

/**
 * Generate sample transactions for demo purposes
 */
export function generateSampleTransactions() {
  return [
    { id: 'TXN-90271', amount: 49999, recipient: 'Unknown - Rajesh Kumar', method: 'UPI', description: 'Account verification fee', sourceApp: 'phonepe' },
    { id: 'TXN-90272', amount: 500, recipient: 'EasyEarnings@paytm', method: 'UPI', description: 'Registration fee for job', sourceApp: 'paytm' },
    { id: 'TXN-90273', amount: 25000, recipient: 'Legal Dept - Settlement', method: 'NEFT', description: 'Court case settlement', sourceApp: 'neft' },
    { id: 'TXN-90274', amount: 1200, recipient: 'Flipkart Seller', method: 'UPI', description: 'Product purchase', sourceApp: 'gpay' },
    { id: 'TXN-90275', amount: 150000, recipient: 'CryptoInvest Returns', method: 'IMPS', description: 'Investment deposit for 10x returns', sourceApp: 'amazonpay' },
  ];
}

// ---- Conversations pool for simulation ----
const FRAUD_CONVERSATIONS = [
  'Dear Customer, URGENT message from SBI Bank. Your account will be BLOCKED. Share your OTP immediately for verification. Call 9876543210 now! Account suspended.',
  'Congratulations! You won Rs 5,00,000 lottery prize. Pay processing fee of Rs 2999 via UPI to claim@lottery. Send money now! Limited time. Click bit.ly/claim-prize',
  'This is HDFC bank officer Rajesh Kumar calling from fraud department. We detected unauthorized transaction of Rs 49,999. Share your card number, CVV, and OTP to block it immediately!',
  'Install AnyDesk app now and share 9-digit code. I am senior manager from customer care. Your net banking password is needed to reset security. Urgent — do it now!',
  'Work from home earn Rs 10,000 daily. No investment needed. Join Telegram group. Pay one-time registration fee Rs 500 to activate. Send to earnings@paytm immediately!',
  'RBI compliance department notice: Your PAN is linked to suspicious transactions. Click kyc-update.bit.ly to verify aadhaar and PAN details or face legal action within 24 hours.',
  'Your account has FIR filed against it. Send Rs 25,000 to legal settlement UPI to avoid arrest. This is from police cyber cell. Warrant issued. Pay immediately.',
  'You are selected for Amazon lucky draw prize Rs 10 lakh. Transfer Rs 4999 tax deposit via Google Pay to claim. Offer expires in 1 hour. Hurry!',
];

const SUSPICIOUS_CONVERSATIONS = [
  'Hi, I am calling from your bank. We need to update your KYC urgently. Please visit our portal and fill your details. Send your PAN card number for verification.',
  'Dear user your account shows unusual activity. Please verify identity. What is your date of birth and mother maiden name? Contact our helpline 1800-XXX for details.',
  'Investment opportunity: Guaranteed 30% returns monthly. Join our exclusive Telegram group. Small initial deposit required to start. Limited seats remaining.',
];

const SAFE_CONVERSATIONS = [
  'Hey, are you coming to the meeting tomorrow at 3 PM? I shared the updated documents on the drive. Let me know if you need changes.',
  'Hi! Your order #12345 has been shipped. Expected delivery: March 7. Track at official-store.com/track. Thank you for shopping with us!',
  'Reminder: Your electricity bill of Rs 1,850 is due on March 10. Pay via the official BSES app or bank portal. No action needed if already paid.',
  'Good morning! Team standup at 10 AM. Please update your JIRA tickets before the call. Coffee is on me today!',
  'Happy birthday! Wishing you a wonderful year ahead. Let us catch up for dinner this weekend. My treat!',
  'Your mutual fund SIP of Rs 5,000 has been invested successfully for March. NAV: 45.23. View portfolio in the app.',
  'Flight PNR confirmed: DEL-BOM March 15, 8:00 AM. Web check-in opens 48 hrs before. Have a safe journey!',
];

/**
 * Generate a single random live transaction from a random payment app
 */
export function generateRandomTransaction() {
  const apps = PAYMENT_APP_LIST;
  const app = apps[Math.floor(Math.random() * apps.length)];
  const id = `TXN-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 99).toString().padStart(2, '0')}`;

  // Weighted random: 25% fraud, 15% suspicious, 60% safe
  const roll = Math.random();
  let conversation, isFraud, isSuspicious;
  if (roll < 0.25) {
    conversation = FRAUD_CONVERSATIONS[Math.floor(Math.random() * FRAUD_CONVERSATIONS.length)];
    isFraud = true;
    isSuspicious = false;
  } else if (roll < 0.40) {
    conversation = SUSPICIOUS_CONVERSATIONS[Math.floor(Math.random() * SUSPICIOUS_CONVERSATIONS.length)];
    isFraud = false;
    isSuspicious = true;
  } else {
    conversation = SAFE_CONVERSATIONS[Math.floor(Math.random() * SAFE_CONVERSATIONS.length)];
    isFraud = false;
    isSuspicious = false;
  }

  // Generate realistic amounts — fraud tends to be larger
  const amount = isFraud
    ? Math.floor(Math.random() * 45000) + 5000
    : isSuspicious
    ? Math.floor(Math.random() * 15000) + 1000
    : Math.floor(Math.random() * 8000) + 100;

  const RECIPIENTS_FRAUD = ['Unknown-RajeshK@upi', 'lotterywin@paytm', 'legal.settle@ybl', 'invest.returns@upi', 'easyearn@paytm', 'kyc.verify@bank'];
  const RECIPIENTS_SAFE = ['flipkart.seller@upi', 'swiggy@razorpay', 'amazon@apl', 'bses.delhi@npci', 'irctc@upi', 'zomato@upi', 'bigbasket@ybl', 'friend.ravi@okaxis'];

  const recipient = isFraud
    ? RECIPIENTS_FRAUD[Math.floor(Math.random() * RECIPIENTS_FRAUD.length)]
    : RECIPIENTS_SAFE[Math.floor(Math.random() * RECIPIENTS_SAFE.length)];

  const DESCRIPTIONS_FRAUD = ['Account verification', 'Prize claim fee', 'Security deposit', 'Registration fee', 'Settlement payment', 'KYC processing'];
  const DESCRIPTIONS_SAFE = ['Product purchase', 'Food delivery', 'Online shopping', 'Bill payment', 'Travel booking', 'Grocery order', 'Money to friend', 'Subscription'];

  const description = isFraud || isSuspicious
    ? DESCRIPTIONS_FRAUD[Math.floor(Math.random() * DESCRIPTIONS_FRAUD.length)]
    : DESCRIPTIONS_SAFE[Math.floor(Math.random() * DESCRIPTIONS_SAFE.length)];

  return {
    id,
    amount,
    recipient,
    method: app.id === 'neft' ? 'NEFT' : 'UPI',
    description,
    sourceApp: app.id,
    conversationText: conversation,
    receivedAt: new Date().toISOString(),
    // These will be populated after processing
    status: 'PENDING',
    decision: null,
    analysis: null,
  };
}

export default { analyzeConversation, generateInvestigatorResponse, evaluateResponse, processTransaction };
