import React, { useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ConversationAnalyzer from './pages/ConversationAnalyzer';
import AIInvestigator from './pages/AIInvestigator';
import FraudAlerts from './pages/FraudAlerts';
import KnowledgeBase from './pages/KnowledgeBase';
import TransactionGateway from './pages/TransactionGateway';
import EmailScanner from './pages/EmailScanner';

function App() {
  const [user, setUser] = useState(null);
  const [emailScanResults, setEmailScanResults] = useState(null);
  const [gmailConnected, setGmailConnected] = useState(false);

  const handleLogin = useCallback((userData) => {
    setUser(userData);
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
  }, []);

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard emailScanResults={emailScanResults} gmailConnected={gmailConnected} />} />
          <Route path="/analyzer" element={<ConversationAnalyzer />} />
          <Route path="/investigator" element={<AIInvestigator />} />
          <Route path="/alerts" element={<FraudAlerts />} />
          <Route path="/knowledge" element={<KnowledgeBase />} />
          <Route path="/transactions" element={<TransactionGateway />} />
          <Route path="/emails" element={<EmailScanner onScanComplete={setEmailScanResults} onConnectionChange={setGmailConnected} />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
