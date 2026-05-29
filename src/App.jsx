
import React, { useState, useEffect } from 'react';
import { Bot, Key, CheckCircle, AlertTriangle, ShieldCheck, Cpu, Video } from 'lucide-react';
import ResumeUploader from './components/ResumeUploader';
import InterviewConsole from './components/InterviewConsole';
import FeedbackDashboard from './components/FeedbackDashboard';
import { 
  getApiKey, 
  saveApiKey, 
  generateQuestions, 
  evaluateInterview, 
  isDemoMode 
} from './services/gemini';

export default function App() {
  const [phase, setPhase] = useState('SETUP'); // SETUP | LOADING | INTERVIEW | FEEDBACK
  const [loadingMessage, setLoadingMessage] = useState('');
  
  // Setup inputs
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [role, setRole] = useState('Java Developer');
  const [jobDescription, setJobDescription] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Mid');

  // Interview state
  const [questions, setQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null);

  // Sync stored key on mount
  useEffect(() => {
    const key = getApiKey();
    if (key) {
      setApiKeyInput(key);
      setHasApiKey(true);
    }
  }, []);

  const handleSaveKey = () => {
    saveApiKey(apiKeyInput.trim());
    setHasApiKey(!!apiKeyInput.trim());
    alert(apiKeyInput.trim() ? "Gemini API Key saved securely to your browser!" : "API Key cleared. Application running in Demo Mode.");
  };

  const handleStartInterview = async () => {
    if (!resumeText) {
      alert("Please upload your PDF resume or paste its plain text before starting.");
      return;
    }

    setPhase('LOADING');
    setLoadingMessage("AI Interviewer is analyzing your resume and drafting custom technical questions...");

    try {
      const generated = await generateQuestions(
        resumeText, 
        role, 
        jobDescription, 
        experienceLevel
      );
      setQuestions(generated);
      setPhase('INTERVIEW');
    } catch (err) {
      console.error(err);
      alert("Failed to initialize interview questions. Starting Demo Mode fallback.");
    }
  };

  const handleInterviewComplete = async (answers) => {
    setUserAnswers(answers);
    setPhase('LOADING');
    setLoadingMessage("Compiling your answers and running visual alignment tests against your target role...");

    try {
      const evaluation = await evaluateInterview(
        questions,
        answers,
        resumeText,
        role
      );
      setFeedback(evaluation);
      setPhase('FEEDBACK');
    } catch (err) {
      console.error(err);
      alert("Evaluation failed. Rendering local simulated analysis.");
    }
  };

  const handleRestart = () => {
    setQuestions([]);
    setUserAnswers([]);
    setFeedback(null);
    setPhase('SETUP');
  };

  return (
    <div className="app-container">
      {/* Premium Header */}
      <header>
        <div className="logo">
          <Bot className="logo-icon" size={28} />
          <span>PrepAI.io</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="api-badge" style={{ backgroundColor: hasApiKey ? 'var(--success-glow)' : 'rgba(245, 158, 11, 0.1)', color: hasApiKey ? 'var(--success)' : 'var(--warning)', borderColor: hasApiKey ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)', border: '1px solid' }}>
            {hasApiKey ? <ShieldCheck size={12} /> : <Cpu size={12} />}
            <span>{hasApiKey ? "Gemini Live Mode" : "Demo Mode Active"}</span>
          </div>
          <span className="app-subtitle">Mock Interview Hub</span>
        </div>
      </header>

      {/* Screen Routing */}
      {phase === 'SETUP' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Welcome Dashboard */}
          <div className="glass-card glow-indigo" style={{ padding: '32px', textAlign: 'center' }}>
            <h1 className="gradient-text" style={{ fontSize: '42px', fontWeight: '800', marginBottom: '8px' }}>
              Face-to-Face AI Mock Interviewer
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '16px', maxWidth: '700px', margin: '0 auto' }}>
              Practice interviews in a realistic, video-monitored setting. Upload your resume, set your target role, and let our AI evaluate your technical capabilities, body alignment, and communication.
            </p>
          </div>

          <div className="setup-grid">
            {/* Left Column: Form Details */}
            <div className="glass-card glow-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', borderBottom: '1px solid var(--border-light)', paddingBottom: '12px' }}>
                Interview Configuration
              </h3>

              {/* Role and Level */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Job Role</label>
                  <select 
                    className="form-input"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="Java Developer">Java Developer</option>
                    <option value="Python Developer">Python Developer</option>
                    <option value="Frontend Developer">Frontend Developer (React)</option>
                    <option value="Backend Developer">Backend Developer (Node.js)</option>
                    <option value="SQL Developer">SQL Developer</option>
                    <option value="Software Tester">Software Tester (General)</option>
                    <option value="Manual Tester">Manual Tester</option>
                    <option value="Automation Tester">Automation Tester</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Experience Level</label>
                  <select 
                    className="form-input"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                  >
                    <option value="Junior">Junior (Beginner)</option>
                    <option value="Mid">Mid-Level (Intermediate)</option>
                    <option value="Senior">Senior (Advanced)</option>
                  </select>
                </div>
              </div>

              {/* Optional Job Description */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Job Description / Focus (Optional)</label>
                <textarea 
                  className="form-input" 
                  placeholder="Paste specific bullet points or core tech requirements to align the AI questions closely..."
                  style={{ minHeight: '80px', fontFamily: 'var(--font-sans)', resize: 'vertical' }}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              {/* Secure API Key panel */}
              <div style={{ padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <Key size={16} style={{ color: 'var(--accent-cyan)' }} />
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>Secure Gemini API Settings</span>
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', lineHeight: '1.4' }}>
                  Enter your Google Gemini API key to run actual AI assessments. Keys are stored locally in your browser and never transit outside your system.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="password" 
                    className="form-input" 
                    style={{ fontSize: '13px', padding: '8px 12px' }}
                    placeholder="AIzaSy..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />
                  <button 
                    onClick={handleSaveKey} 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 16px', fontSize: '13px' }}
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Uploader */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <ResumeUploader onResumeParsed={setResumeText} parsedText={resumeText} />
              
              {/* Mandatory Webcam details callout */}
              <div className="glass-card" style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', borderLeft: '4px solid var(--primary)', backgroundColor: 'rgba(99, 102, 241, 0.03)' }}>
                <Video size={24} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>Mandatory Camera & Audio Monitoring</h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4', marginTop: '4px' }}>
                    This simulator enforces strict visual connection. You must grant camera and microphone access when prompted to enter the interview lobby. If denied, inputs will remain locked.
                  </p>
                </div>
              </div>

              {/* Begin CTA */}
              <button 
                onClick={handleStartInterview} 
                className={`btn btn-primary ${!resumeText ? 'btn-disabled' : ''}`}
                style={{ width: '100%', padding: '16px', fontSize: '16px', height: '54px' }}
                disabled={!resumeText}
              >
                <span>Enter Lobby & Start Mock Interview</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'LOADING' && (
        <div className="loading-screen">
          <div className="loader-spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }}></div>
          <p className="loading-title">{loadingMessage}</p>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>This will take just a few seconds...</span>
        </div>
      )}

      {phase === 'INTERVIEW' && (
        <InterviewConsole 
          questions={questions}
          role={role}
          onInterviewComplete={handleInterviewComplete}
          onExitEarly={handleRestart}
        />
      )}

      {phase === 'FEEDBACK' && (
        <FeedbackDashboard 
          feedback={feedback}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
