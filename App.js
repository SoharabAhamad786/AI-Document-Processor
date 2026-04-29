import React, { useState, useRef } from 'react';
import {
  Upload, FileText, Mail, ClipboardList, Zap, Tag, ArrowRight,
  CheckCircle, AlertCircle, Clock, RefreshCw, ChevronDown, Inbox,
  BarChart2, Shield, X, Copy, Check
} from 'lucide-react';
import './App.css';

const ANTHROPIC_API_KEY = 'YOUR_ANTHROPIC_API_KEY'; // Replace with your key

const CATEGORIES = {
  Invoice: { color: '#e8f5e9', border: '#66bb6a', text: '#2e7d32', icon: '🧾' },
  'Support Request': { color: '#e3f2fd', border: '#42a5f5', text: '#1565c0', icon: '🛟' },
  'Legal Document': { color: '#fce4ec', border: '#ef5350', text: '#b71c1c', icon: '⚖️' },
  'HR/Onboarding': { color: '#f3e5f5', border: '#ab47bc', text: '#6a1b9a', icon: '👤' },
  'Sales/Lead': { color: '#fff8e1', border: '#ffca28', text: '#f57f17', icon: '📈' },
  'Technical Report': { color: '#e0f2f1', border: '#26a69a', text: '#00695c', icon: '🔧' },
  'Complaint': { color: '#fbe9e7', border: '#ff7043', text: '#bf360c', icon: '⚠️' },
  'General Inquiry': { color: '#f5f5f5', border: '#9e9e9e', text: '#424242', icon: '💬' },
};

const PRIORITY = {
  High: { color: '#ffebee', text: '#c62828', dot: '#e53935' },
  Medium: { color: '#fff3e0', text: '#e65100', dot: '#fb8c00' },
  Low: { color: '#e8f5e9', text: '#1b5e20', dot: '#43a047' },
};

const SAMPLE_INPUTS = [
  {
    label: 'Invoice Email',
    content: `From: billing@acmecorp.com
Subject: Invoice #INV-2024-0892 Due

Hi Team,

Please find attached invoice #INV-2024-0892 for $4,250.00 for the web development services rendered in October 2024. Payment is due by November 30, 2024.

Please process this at your earliest convenience. Late payments incur a 2% monthly fee.

Regards,
Acme Corp Billing`
  },
  {
    label: 'Support Ticket',
    content: `Hello Support,

I've been trying to login to my account for the past 3 days and keep getting "Invalid credentials" even after resetting my password twice. This is extremely urgent as I have a deadline tomorrow and cannot access my project files.

My account email: john.doe@company.com
Account ID: USR-88421

Please escalate this ASAP!

John`
  },
  {
    label: 'Sales Lead',
    content: `Hi,

I came across your product at the TechSummit conference last week and I'm very interested in purchasing 50 enterprise licenses for our company of 200 employees. We're currently using a competitor's product but their pricing has become unreasonable.

Can we schedule a demo call this week? Budget is pre-approved up to $80,000 annually.

Best,
Sarah Mitchell
VP of Operations, GlobalTech Inc.`
  }
];

export default function App() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('input');
  const [dragOver, setDragOver] = useState(false);
  const [useMock, setUseMock] = useState(ANTHROPIC_API_KEY === 'YOUR_ANTHROPIC_API_KEY');
  const fileRef = useRef();

  const processDocument = async () => {
    if (!input.trim()) return;
    if (ANTHROPIC_API_KEY === 'YOUR_ANTHROPIC_API_KEY' && !useMock) {
      setError('No Anthropic API key found. Enable Mock mode or add your key to src/App.js');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);

    const systemPrompt = `You are an intelligent document processing AI. Analyze the given text and extract structured information.
Respond ONLY with a valid JSON object (no markdown, no backticks) with exactly this structure:
{
  "category": "one of: Invoice, Support Request, Legal Document, HR/Onboarding, Sales/Lead, Technical Report, Complaint, General Inquiry",
  "priority": "High, Medium, or Low",
  "summary": "2-3 sentence summary of the document",
  "sentiment": "Positive, Neutral, or Negative",
  "entities": {
    "people": ["list of names mentioned"],
    "organizations": ["list of companies/orgs"],
    "amounts": ["list of monetary amounts"],
    "dates": ["list of dates mentioned"],
    "emails": ["list of email addresses"]
  },
  "keyPoints": ["up to 4 key points as bullet items"],
  "recommendedAction": "one clear recommended next step",
  "routeTo": "department or role this should go to",
  "urgencyReason": "brief reason for the priority level"
}`;

    try {
      let parsed;
      if (useMock || ANTHROPIC_API_KEY === 'YOUR_ANTHROPIC_API_KEY') {
        // Use local mock response when key is missing or mock mode enabled
        parsed = await mockProcessDocument(input);
      } else {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            system: systemPrompt,
            messages: [{ role: 'user', content: `Process this document:\n\n${input}` }]
          })
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error?.message || 'API request failed');
        }

        const data = await response.json();
        const text = data.content[0].text.trim();
        parsed = JSON.parse(text);
      }

      setResult(parsed);
      setHistory(prev => [{ input: input.slice(0, 80) + '...', result: parsed, time: new Date() }, ...prev.slice(0, 4)]);
      setActiveTab('result');
    } catch (e) {
      setError(e.message.includes('JSON') ? 'Unexpected response format. Please try again.' : e.message);
    } finally {
      setLoading(false);
    }
  };

  // Simple mock processor to allow running the UI without an API key
  const mockProcessDocument = async (text) => {
    // heuristic category detection
    const t = text.toLowerCase();
    let category = 'General Inquiry';
    if (t.includes('invoice') || /\$\d|usd|invoice|amount/.test(t)) category = 'Invoice';
    else if (t.includes('support') || t.includes('login') || t.includes('invalid credentials')) category = 'Support Request';
    else if (t.includes('contract') || t.includes('agreement') || t.includes('terms')) category = 'Legal Document';
    else if (t.includes('onboard') || t.includes('welcome') || t.includes('employee')) category = 'HR/Onboarding';
    else if (t.includes('license') || t.includes('budget') || t.includes('demo')) category = 'Sales/Lead';
    else if (t.includes('report') || t.includes('analysis')) category = 'Technical Report';

    let priority = 'Low';
    if (t.includes('urgent') || t.includes('asap') || t.includes('deadline') || t.includes('cannot access')) priority = 'High';
    else if (t.includes('please') || t.includes('soon')) priority = 'Medium';

    const emails = Array.from(new Set((text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])));
    const amounts = Array.from(new Set((text.match(/\$\s?\d{1,3}(?:[\,\d]{0,})?(?:\.\d{2})?/g) || [])));
    const dates = Array.from(new Set((text.match(/\b(?:Jan(?:uary)?|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep(?:tember)?|Oct|Nov|Dec)[^,\n\r]*\d{2,4}|\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b|\b\w+ \d{1,2},? \d{4}\b/g) || [])));
    const people = [];
    const orgs = Array.from(new Set((text.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+){0,2}\b/g) || []).filter(w => !w.toLowerCase().startsWith('subject') && w.length > 2)));

    // try to pull signature name
    const sig = text.match(/(?:regards|best|sincerely|thanks),?\s*\n?\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/i);
    if (sig && sig[1]) people.push(sig[1]);

    const summary = (text.split('\n').slice(0,3).map(s=>s.trim()).filter(Boolean).join(' ')).slice(0,300) || 'No summary available.';
    const keyPoints = [];
    if (amounts.length) keyPoints.push(`Amount: ${amounts[0]}`);
    if (dates.length) keyPoints.push(`Date mentioned: ${dates[0]}`);
    if (emails.length) keyPoints.push(`Contact: ${emails[0]}`);
    if (!keyPoints.length) keyPoints.push('No explicit key points detected.');

    await new Promise(r => setTimeout(r, 700)); // simulate latency

    return {
      category,
      priority,
      summary,
      sentiment: 'Neutral',
      entities: {
        people,
        organizations: orgs.slice(0,5),
        amounts,
        dates,
        emails
      },
      keyPoints: keyPoints.slice(0,4),
      recommendedAction: category === 'Invoice' ? 'Forward to Finance and process payment.' : 'Review and route to the appropriate team.',
      routeTo: category === 'Invoice' ? 'Finance' : (category === 'Support Request' ? 'Support' : 'Ops'),
      urgencyReason: priority === 'High' ? 'Marked as urgent in the text' : 'No urgent indicators found'
    };
  };

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setInput(e.target.result);
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const copyResult = () => {
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cat = result ? CATEGORIES[result.category] : null;
  const pri = result ? PRIORITY[result.priority] : null;

  return (
    <div className="app">
      <div className="noise" />

      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon"><Zap size={18} /></div>
            <span className="logo-text">DocFlow <span className="logo-ai">AI</span></span>
          </div>
          <div className="header-stats">
            <div className="stat"><BarChart2 size={13} />{history.length} processed</div>
            <div className="stat"><Shield size={13} />Powered by Claude</div>
          </div>
        </div>
      </header>

      <main className="main">
        {/* Hero */}
        <div className="hero">
          <div className="hero-badge">Smart Automation · Hackathon Demo</div>
          <h1 className="hero-title">AI Document<br /><span className="hero-accent">Processor</span></h1>
          <p className="hero-sub">Paste any email, form, or document. Get instant categorization, extraction, and routing.</p>
        </div>

        <div className="workspace">
          {/* Left Panel */}
          <div className="panel input-panel">
            <div className="panel-tabs">
              <button className={`tab ${activeTab === 'input' ? 'active' : ''}`} onClick={() => setActiveTab('input')}>
                <FileText size={14} /> Input
              </button>
              <button className={`tab ${activeTab === 'result' ? 'active' : ''}`} onClick={() => setActiveTab('result')} disabled={!result}>
                <CheckCircle size={14} /> Result
              </button>
              <button className={`tab ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                <Clock size={14} /> History ({history.length})
              </button>
            </div>

            {activeTab === 'input' && (
              <div className="tab-content">
                <div className="samples-row">
                  <span className="samples-label">Try a sample:</span>
                  {SAMPLE_INPUTS.map(s => (
                    <button key={s.label} className="sample-btn" onClick={() => setInput(s.content)}>
                      {s.label}
                    </button>
                  ))}
                </div>

                <div
                  className={`drop-zone ${dragOver ? 'drag-active' : ''}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current.click()}
                >
                  <Upload size={16} />
                  <span>Drop a .txt file or click to upload</span>
                  <input ref={fileRef} type="file" accept=".txt,.md,.csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
                </div>

                <textarea
                  className="doc-input"
                  placeholder="Paste your email, form response, support ticket, invoice, or any document here..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  rows={14}
                />

                {error && (
                  <div className="error-box">
                    <AlertCircle size={15} />{error}
                  </div>
                )}

                <div className="action-row">
                  <span className="char-count">{input.length} chars</span>
                  {input && <button className="clear-btn" onClick={() => { setInput(''); setResult(null); }}><X size={13} /> Clear</button>}
                  <button
                    className="clear-btn"
                    title="Toggle mock/demo mode (safe when no API key)"
                    onClick={() => setUseMock(v => !v)}
                    style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    {useMock ? 'Mock: ON' : 'Mock: OFF'}
                  </button>
                  <button className="process-btn" onClick={processDocument} disabled={!input.trim() || loading}>
                    {loading ? <><RefreshCw size={15} className="spin" /> Processing…</> : <><Zap size={15} /> Process Document</>}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'result' && result && (
              <div className="tab-content result-tab">
                <div className="result-header" style={{ background: cat?.color, borderColor: cat?.border }}>
                  <div className="result-cat" style={{ color: cat?.text }}>
                    <span className="cat-icon">{cat?.icon}</span>
                    {result.category}
                  </div>
                  <div className="result-meta">
                    <span className="priority-badge" style={{ background: pri?.color, color: pri?.text }}>
                      <span className="priority-dot" style={{ background: pri?.dot }} />
                      {result.priority} Priority
                    </span>
                    <span className="sentiment-badge">{result.sentiment}</span>
                  </div>
                </div>

                <div className="result-body">
                  <div className="result-section">
                    <div className="section-label"><FileText size={12} /> Summary</div>
                    <p className="summary-text">{result.summary}</p>
                  </div>

                  <div className="result-grid-2">
                    <div className="result-section">
                      <div className="section-label"><Inbox size={12} /> Route To</div>
                      <div className="route-chip">{result.routeTo}</div>
                    </div>
                    <div className="result-section">
                      <div className="section-label"><Clock size={12} /> Urgency</div>
                      <p className="small-text">{result.urgencyReason}</p>
                    </div>
                  </div>

                  <div className="result-section">
                    <div className="section-label"><ArrowRight size={12} /> Recommended Action</div>
                    <div className="action-box">{result.recommendedAction}</div>
                  </div>

                  <div className="result-section">
                    <div className="section-label"><ClipboardList size={12} /> Key Points</div>
                    <ul className="key-points">
                      {result.keyPoints.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>

                  <div className="result-section">
                    <div className="section-label"><Tag size={12} /> Extracted Entities</div>
                    <div className="entities-grid">
                      {Object.entries(result.entities).map(([key, vals]) =>
                        vals.length > 0 && (
                          <div key={key} className="entity-group">
                            <span className="entity-key">{key}</span>
                            <div className="entity-vals">
                              {vals.map((v, i) => <span key={i} className="entity-tag">{v}</span>)}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>

                <div className="result-footer">
                  <button className="copy-btn" onClick={copyResult}>
                    {copied ? <><Check size={13} /> Copied!</> : <><Copy size={13} /> Copy JSON</>}
                  </button>
                  <button className="process-btn small" onClick={() => setActiveTab('input')}>
                    <Mail size={13} /> New Document
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="tab-content history-tab">
                {history.length === 0 ? (
                  <div className="empty-history">
                    <Clock size={32} opacity={0.2} />
                    <p>No documents processed yet</p>
                  </div>
                ) : (
                  history.map((h, i) => {
                    const hCat = CATEGORIES[h.result.category];
                    const hPri = PRIORITY[h.result.priority];
                    return (
                      <div key={i} className="history-item" onClick={() => { setResult(h.result); setActiveTab('result'); }}>
                        <div className="history-cat" style={{ background: hCat?.color, color: hCat?.text }}>
                          {hCat?.icon} {h.result.category}
                        </div>
                        <p className="history-preview">{h.input}</p>
                        <div className="history-meta">
                          <span style={{ color: hPri?.dot }}>● {h.result.priority}</span>
                          <span>{h.time.toLocaleTimeString()}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right Panel - Live Result Preview */}
          <div className="panel side-panel">
            <div className="side-panel-title">Live Analysis</div>

            {!result && !loading && (
              <div className="idle-state">
                <div className="idle-icon"><Zap size={28} opacity={0.3} /></div>
                <p>Your analysis will appear here</p>
                <div className="idle-features">
                  {['Category detection', 'Priority scoring', 'Entity extraction', 'Smart routing'].map(f => (
                    <div key={f} className="idle-feature"><CheckCircle size={12} />{f}</div>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="loading-state">
                <div className="loading-ring" />
                <p>Claude is reading your document…</p>
                <div className="loading-steps">
                  {['Parsing content', 'Detecting category', 'Extracting entities', 'Generating summary'].map((s, i) => (
                    <div key={s} className="loading-step" style={{ animationDelay: `${i * 0.4}s` }}>
                      <RefreshCw size={11} className="spin" />{s}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result && !loading && (
              <div className="quick-result">
                <div className="quick-category" style={{ background: cat?.color, borderColor: cat?.border }}>
                  <span style={{ fontSize: 28 }}>{cat?.icon}</span>
                  <div>
                    <div className="qr-label">Category</div>
                    <div className="qr-value" style={{ color: cat?.text }}>{result.category}</div>
                  </div>
                </div>

                <div className="quick-stats">
                  <div className="qs-item">
                    <span className="qs-label">Priority</span>
                    <span className="qs-value" style={{ color: pri?.dot }}>{result.priority}</span>
                  </div>
                  <div className="qs-item">
                    <span className="qs-label">Sentiment</span>
                    <span className="qs-value">{result.sentiment}</span>
                  </div>
                  <div className="qs-item">
                    <span className="qs-label">Route To</span>
                    <span className="qs-value">{result.routeTo}</span>
                  </div>
                </div>

                <div className="quick-action">
                  <div className="qa-label">Next Action</div>
                  <div className="qa-text">{result.recommendedAction}</div>
                </div>

                <div className="entity-counts">
                  {Object.entries(result.entities).map(([k, v]) =>
                    v.length > 0 && (
                      <div key={k} className="ec-item">
                        <span className="ec-count">{v.length}</span>
                        <span className="ec-label">{k}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
