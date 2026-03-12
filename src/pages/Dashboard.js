import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, ShieldAlert, ShieldCheck, AlertTriangle, Eye,
  TrendingUp, Activity, Users, Zap, BarChart3, PieChart,
  ArrowUpRight, ArrowDownRight, MessageSquare, Mail, Inbox, CheckCircle
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { generateDashboardStats } from '../engine/fraudDetection';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler
);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(15, 15, 35, 0.95)',
      borderColor: 'rgba(99, 102, 241, 0.3)',
      borderWidth: 1,
      cornerRadius: 12,
      padding: 12,
      titleFont: { family: 'Inter', size: 12, weight: 600 },
      bodyFont: { family: 'Inter', size: 11 },
      titleColor: '#e2e8f0',
      bodyColor: 'rgba(255,255,255,0.6)',
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false },
      ticks: { color: 'rgba(255,255,255,0.3)', font: { family: 'Inter', size: 10 } },
    },
    y: {
      grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false },
      ticks: { color: 'rgba(255,255,255,0.3)', font: { family: 'Inter', size: 10 } },
    },
  },
};

function StatCard({ icon: Icon, label, value, change, changeType, color, delay }) {
  const colorMap = {
    primary: { bg: 'bg-primary-500/10', border: 'border-primary-500/20', text: 'text-primary-400', icon: 'text-primary-400' },
    danger: { bg: 'bg-danger-500/10', border: 'border-danger-500/20', text: 'text-danger-400', icon: 'text-danger-400' },
    warning: { bg: 'bg-warning-500/10', border: 'border-warning-500/20', text: 'text-warning-400', icon: 'text-warning-400' },
    safe: { bg: 'bg-safe-500/10', border: 'border-safe-500/20', text: 'text-safe-400', icon: 'text-safe-400' },
    accent: { bg: 'bg-accent-500/10', border: 'border-accent-500/20', text: 'text-accent-400', icon: 'text-accent-400' },
  };
  const c = colorMap[color] || colorMap.primary;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay * 0.1, duration: 0.4 }}
      className="glass-card-hover p-5"
    >
      <div className="flex items-center justify-between">
        <div className={`w-10 h-10 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${c.icon}`} />
        </div>
        {change !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${changeType === 'up' ? 'text-danger-400' : 'text-safe-400'}`}>
            {changeType === 'up' ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {change}%
          </div>
        )}
      </div>
      <div className="mt-3">
        <div className="text-2xl font-bold text-white">{typeof value === 'number' ? value.toLocaleString() : value}</div>
        <div className="text-xs text-white/30 mt-0.5">{label}</div>
      </div>
    </motion.div>
  );
}

export default function Dashboard({ emailScanResults, gmailConnected }) {
  const stats = generateDashboardStats();
  const navigate = useNavigate();

  const trendChartData = {
    labels: stats.trendData.labels,
    datasets: [
      {
        label: 'Fraud',
        data: stats.trendData.fraud,
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: 'Suspicious',
        data: stats.trendData.suspicious,
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.05)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
      {
        label: 'Safe',
        data: stats.trendData.safe,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.05)',
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
      },
    ],
  };

  const trendOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: {
        display: true,
        position: 'top',
        align: 'end',
        labels: {
          color: 'rgba(255,255,255,0.4)',
          font: { family: 'Inter', size: 10 },
          boxWidth: 8,
          boxHeight: 8,
          borderRadius: 4,
          useBorderRadius: true,
          padding: 15,
        },
      },
    },
  };

  const scamDistData = {
    labels: stats.scamDistribution.map(s => s.type),
    datasets: [{
      data: stats.scamDistribution.map(s => s.count),
      backgroundColor: [
        'rgba(239, 68, 68, 0.8)',
        'rgba(99, 102, 241, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(20, 184, 166, 0.8)',
        'rgba(168, 85, 247, 0.8)',
        'rgba(236, 72, 153, 0.8)',
        'rgba(34, 197, 94, 0.8)',
        'rgba(107, 114, 128, 0.8)',
      ],
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: {
        display: true,
        position: 'right',
        labels: {
          color: 'rgba(255,255,255,0.4)',
          font: { family: 'Inter', size: 10 },
          boxWidth: 8,
          boxHeight: 8,
          borderRadius: 4,
          useBorderRadius: true,
          padding: 8,
        },
      },
      tooltip: chartOptions.plugins.tooltip,
    },
  };

  const riskDistData = {
    labels: stats.riskDistribution.map(r => r.range),
    datasets: [{
      label: 'Conversations',
      data: stats.riskDistribution.map(r => r.count),
      backgroundColor: stats.riskDistribution.map((_, i) => {
        if (i <= 2) return 'rgba(34, 197, 94, 0.7)';
        if (i <= 6) return 'rgba(245, 158, 11, 0.7)';
        return 'rgba(239, 68, 68, 0.7)';
      }),
      borderWidth: 0,
      borderRadius: 6,
    }],
  };

  const keywordData = {
    labels: stats.keywordFrequency.map(k => k.keyword),
    datasets: [{
      label: 'Frequency',
      data: stats.keywordFrequency.map(k => k.count),
      backgroundColor: 'rgba(99, 102, 241, 0.6)',
      borderColor: 'rgba(99, 102, 241, 0.8)',
      borderWidth: 1,
      borderRadius: 6,
    }],
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <LayoutDashboard className="w-7 h-7 text-primary-400" />
            Fraud Monitoring Dashboard
          </h1>
          <p className="text-sm text-white/40 mt-1">Real-time fraud analytics and intelligence overview</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-500/10 border border-primary-500/20">
          <Activity className="w-3.5 h-3.5 text-primary-400 animate-pulse" />
          <span className="text-xs text-primary-400 font-medium">Live Monitoring</span>
        </div>
      </div>

      {/* Gmail Integration Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className={`glass-card p-6 border ${gmailConnected ? 'border-safe-500/20 bg-gradient-to-r from-safe-500/5 to-accent-500/5' : 'border-primary-500/10 bg-gradient-to-r from-primary-500/5 to-accent-500/5'}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center ${gmailConnected ? 'bg-gradient-to-br from-safe-500/20 to-accent-500/20 border-safe-500/20' : 'bg-gradient-to-br from-primary-500/20 to-accent-500/20 border-primary-500/20'}`}>
              <Mail className={`w-7 h-7 ${gmailConnected ? 'text-safe-400' : 'text-primary-400'}`} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Email Fraud Scanner
                {gmailConnected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-safe-500/15 text-safe-400 text-[10px] font-semibold border border-safe-500/20">
                    <CheckCircle className="w-3 h-3" /> Connected
                  </span>
                )}
              </h3>
              <p className="text-xs text-white/40 mt-0.5">
                {gmailConnected
                  ? `Gmail linked • ${emailScanResults ? `${emailScanResults.total} emails scanned` : 'Ready to scan'}`
                  : 'Connect your Gmail to scan emails for phishing, scam, and fraud patterns'}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/emails')}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold text-sm shadow-lg transition-all hover:scale-[1.02] ${
              gmailConnected
                ? 'bg-gradient-to-r from-safe-500 to-accent-500 shadow-safe-500/20 hover:shadow-safe-500/35'
                : 'bg-gradient-to-r from-primary-500 to-accent-500 shadow-primary-500/20 hover:shadow-primary-500/35'
            }`}
          >
            <Mail className="w-4 h-4" />
            {gmailConnected ? 'Open Scanner' : 'Connect Gmail'}
          </button>
        </div>
      </motion.div>

      {/* Email Scan Results */}
      {emailScanResults && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <h3 className="text-sm font-semibold text-white/50 mb-3 flex items-center gap-2">
            <Inbox className="w-4 h-4 text-accent-400" />
            Email Scan Summary
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Inbox} label="Emails Scanned" value={emailScanResults.total} color="primary" delay={0} />
            <StatCard icon={ShieldAlert} label="Fraud Emails" value={emailScanResults.fraud} color="danger" delay={1} />
            <StatCard icon={AlertTriangle} label="Suspicious Emails" value={emailScanResults.suspicious} color="warning" delay={2} />
            <StatCard icon={ShieldCheck} label="Safe Emails" value={emailScanResults.safe} color="safe" delay={3} />
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={MessageSquare} label="Total Analyzed" value={stats.totalAnalyzed} change={12.5} changeType="up" color="primary" delay={0} />
        <StatCard icon={ShieldAlert} label="Fraud Detected" value={stats.fraudDetected} change={8.3} changeType="up" color="danger" delay={1} />
        <StatCard icon={AlertTriangle} label="Suspicious" value={stats.suspicious} change={5.1} changeType="up" color="warning" delay={2} />
        <StatCard icon={ShieldCheck} label="Safe" value={stats.safeConversations} change={3.2} changeType="down" color="safe" delay={3} />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Fraud Rate" value={`${stats.fraudRate}%`} color="danger" delay={4} />
        <StatCard icon={BarChart3} label="Avg Risk Score" value={stats.avgRiskScore} color="warning" delay={5} />
        <StatCard icon={Eye} label="Active Investigations" value={stats.activeInvestigations} color="accent" delay={6} />
        <StatCard icon={Zap} label="Alerts Today" value={stats.alertsToday} color="primary" delay={7} />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 glass-card p-5"
        >
          <h3 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary-400" />
            Fraud Trends Over Time
          </h3>
          <div className="h-72">
            <Line data={trendChartData} options={trendOptions} />
          </div>
        </motion.div>

        {/* Scam Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-5"
        >
          <h3 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-accent-400" />
            Scam Type Distribution
          </h3>
          <div className="h-72">
            <Doughnut data={scamDistData} options={doughnutOptions} />
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Score Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-5"
        >
          <h3 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-warning-400" />
            Risk Score Distribution
          </h3>
          <div className="h-64">
            <Bar data={riskDistData} options={chartOptions} />
          </div>
        </motion.div>

        {/* Keyword Frequency */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-5"
        >
          <h3 className="text-sm font-semibold text-white/70 mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-danger-400" />
            Scam Keyword Frequency
          </h3>
          <div className="h-64">
            <Bar
              data={keywordData}
              options={{
                ...chartOptions,
                indexAxis: 'y',
                scales: {
                  ...chartOptions.scales,
                  x: { ...chartOptions.scales.x, position: 'top' },
                },
              }}
            />
          </div>
        </motion.div>
      </div>

      {/* Scam Distribution List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="glass-card p-5"
      >
        <h3 className="text-sm font-semibold text-white/70 mb-4">Scam Type Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.scamDistribution.map((scam, i) => (
            <div key={i} className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-white/60 font-medium">{scam.type}</span>
                <span className="text-xs text-white/30">{scam.percentage}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${scam.percentage * 3.5}%` }}
                  transition={{ duration: 0.8, delay: i * 0.05 }}
                />
              </div>
              <div className="text-lg font-bold text-white/80 mt-1">{scam.count}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
