import React, { useState, useEffect } from 'react';
import { Award, BookOpen, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, RefreshCw, Star } from 'lucide-react';

export default function FeedbackDashboard({ feedback, onRestart }) {
  const [expandedReviews, setExpandedReviews] = useState({});
  const [dashOffset, setDashOffset] = useState(502); // Start at empty circle for animations

  const {
    overallScore = 0,
    subscores = { technical: 0, communication: 0, resumeAlignment: 0 },
    resumeFitInsights = '',
    actionPlan = [],
    reviews = []
  } = feedback;

  // Calculate total points scored out of 50
  const totalPoints = reviews.reduce((sum, r) => sum + r.score, 0);

  useEffect(() => {
    // Trigger animated dial load after render
    const timer = setTimeout(() => {
      const circumference = 502; // 2 * PI * r (r=80)
      const offset = circumference - (circumference * overallScore) / 100;
      setDashOffset(offset);
    }, 100);
    return () => clearTimeout(timer);
  }, [overallScore]);

  const toggleReview = (index) => {
    setExpandedReviews(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // 1-5 scale color classes
  const getScoreClass = (score) => {
    if (score >= 4) return 'high';
    if (score >= 2) return 'mid';
    return 'low';
  };

  // Determine pass/fail thresholds and customized career warnings
  let statusTitle = '';
  let statusText = '';
  let statusColor = '';
  let statusIcon = null;

  if (overallScore >= 75) {
    statusTitle = "Passed!";
    statusText = "Congratulations, you passed this mock interview! You demonstrated strong conceptual alignment and technical suitability for this domain.";
    statusColor = "var(--success)";
    statusIcon = <CheckCircle size={44} style={{ color: "var(--success)", flexShrink: 0 }} />;
  } else if (overallScore >= 50) {
    statusTitle = "Failed (Needs Improvement)";
    statusText = "You failed the mock interview. You need to improve your core concepts and technical depth before retrying.";
    statusColor = "var(--primary)";
    statusIcon = <AlertTriangle size={44} style={{ color: "var(--primary)", flexShrink: 0 }} />;
  } else {
    statusTitle = "Failed (Domain Mismatch)";
    statusText = "This domain is not suited for your current knowledge level. Either drastically increase your study time and try again, or consider exploring a different domain.";
    statusColor = "var(--danger)";
    statusIcon = <AlertTriangle size={44} style={{ color: "var(--danger)", flexShrink: 0 }} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '8px' }}>
      
      {/* Top Banner: Completion status */}
      <div className="glass-card glow-indigo" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px', padding: '24px' }}>
        <div>
          <h2 style={{ fontSize: '28px', display: 'flex', alignItems: 'center', gap: '10px' }} className="gradient-text">
            <Award size={32} style={{ color: 'var(--primary)' }} />
            Interview Assessment Generated
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '4px' }}>
            Here is a deep-dive evaluation of your performance and resume alignment.
          </p>
        </div>
        <button onClick={onRestart} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <RefreshCw size={16} />
          Start New Interview
        </button>
      </div>

      {/* Dynamic Status Alert Banner based on user passing score */}
      <div className="glass-card glow-cyan" style={{ borderLeft: `6px solid ${statusColor}`, display: 'flex', gap: '20px', alignItems: 'center', backgroundColor: 'rgba(21, 16, 12, 0.95)' }}>
        {statusIcon}
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: '800', color: statusColor }}>{statusTitle}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px', lineHeight: '1.4' }}>{statusText}</p>
        </div>
      </div>

      {/* Main Feedback Grid */}
      <div className="feedback-grid">
        
        {/* Left Side: Score Gauges and Action Plan */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Circular overall gauge panel */}
          <div className="glass-card overall-score-panel">
            <h3 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              OVERALL RATING
            </h3>
            
            {/* Visual SVG animated meter dial with Sunset Orange Gradients */}
            <div className="circular-meter">
              <svg className="circular-meter-svg" viewBox="0 0 180 180">
                <defs>
                  <linearGradient id="orangeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--primary)" />
                    <stop offset="100%" stopColor="var(--accent-cyan)" />
                  </linearGradient>
                </defs>
                <circle className="circular-meter-bg" cx="90" cy="90" r="80" />
                <circle 
                  className="circular-meter-fill" 
                  cx="90" 
                  cy="90" 
                  r="80" 
                  style={{ strokeDashoffset: dashOffset }}
                />
              </svg>
              <div className="circular-meter-content">
                <span className="circular-meter-score">{overallScore}%</span>
                <p className="circular-meter-max" style={{ color: statusColor }}>{totalPoints} / 50 PTS</p>
              </div>
            </div>

            {/* Core subscores */}
            <div className="feedback-subscores">
              <div className="subscore-card">
                <p className="subscore-title">Technical</p>
                <p className="subscore-value">{subscores.technical}%</p>
              </div>
              <div className="subscore-card">
                <p className="subscore-title">Comm.</p>
                <p className="subscore-value">{subscores.communication}%</p>
              </div>
              <div className="subscore-card">
                <p className="subscore-title">Resume Fit</p>
                <p className="subscore-value">{subscores.resumeAlignment}%</p>
              </div>
            </div>
          </div>

          {/* Action Plan */}
          <div className="glass-card glow-cyan" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={18} style={{ color: 'var(--accent-cyan)' }} />
              Actionable Study Plan
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {actionPlan.map((step, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', backgroundColor: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', fontWeight: '700', background: 'var(--primary-glow)', color: 'var(--primary)', padding: '2px 6px', borderRadius: '4px', marginTop: '2px' }}>
                    0{idx + 1}
                  </span>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Resume Insights & Question Breakdowns */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Resume Fit Insights */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={18} style={{ color: 'var(--warning)' }} />
              Resume Keyword & Alignment Analysis
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {resumeFitInsights}
            </p>
          </div>

          {/* Detailed Question Review List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>Question-by-Question Assessment</h3>
            
            <div className="feedback-review-list">
              {reviews.map((review, idx) => {
                const isOpen = !!expandedReviews[idx];
                const scoreClass = getScoreClass(review.score);

                return (
                  <div key={idx} className="review-item" style={{ borderColor: isOpen ? 'var(--primary-glow)' : 'var(--border-light)' }}>
                    {/* Header: Clickable toggle */}
                    <div className="review-item-header" onClick={() => toggleReview(idx)}>
                      <div className="review-item-title-section">
                        <span className="review-item-index">{idx + 1}</span>
                        <p className="review-item-question" style={{ fontSize: '14px', lineHeight: '1.4' }}>{review.question}</p>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
                        <span className={`review-item-score-badge ${scoreClass}`} style={{ minWidth: '48px', textAlign: 'center' }}>
                          {review.score} / 5
                        </span>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>

                    {/* Expandable Accordion Body */}
                    {isOpen && (
                      <div className="review-item-body">
                        {/* User Answer */}
                        <div className="review-section">
                          <h4 className="review-section-title">Your Recorded Answer</h4>
                          <p className="review-section-content user-answer">
                            "{review.userAnswer}"
                          </p>
                        </div>

                        {/* Critique */}
                        <div className="review-section">
                          <h4 className="review-section-title" style={{ color: 'var(--accent-cyan)' }}>
                            <AlertTriangle size={14} style={{ color: 'var(--accent-cyan)' }} />
                            AI Coach Critique
                          </h4>
                          <p className="review-section-content critique">
                            {review.critique}
                          </p>
                        </div>

                        {/* Model Ideal Answer */}
                        <div className="review-section">
                          <h4 className="review-section-title" style={{ color: 'var(--accent-cyan)' }}>
                            <CheckCircle size={14} style={{ color: 'var(--accent-cyan)' }} />
                            Ideal Model Answer
                          </h4>
                          <p className="review-section-content model-answer">
                            {review.modelAnswer}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
