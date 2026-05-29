import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, AlertCircle, Play, ArrowRight, Video } from 'lucide-react';
import WebcamStream from './WebcamStream';

export default function InterviewConsole({ 
  questions, 
  onInterviewComplete, 
  onExitEarly,
  role 
}) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  
  // Timer State
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  
  // Web Speech API - Voice Settings
  const [isAiMuted, setIsAiMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // Webcam mandatory check
  const [isCameraActive, setIsCameraActive] = useState(false);

  // References
  const chatBottomRef = useRef(null);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setCurrentAnswer(prev => prev + (prev ? ' ' : '') + finalTranscript);
        }
      };

      rec.onerror = (e) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    } else {
      console.warn("Speech Recognition not supported in this browser.");
    }

    // Start timer
    timerRef.current = setInterval(() => {
      setSecondsElapsed(prev => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) recognitionRef.current.abort();
      window.speechSynthesis.cancel(); // Stop talking on unmount
    };
  }, []);

  // Speak current question whenever it changes
  useEffect(() => {
    if (questions && questions[currentQuestionIdx] && !isAiMuted) {
      speakText(questions[currentQuestionIdx]);
    }
    // Auto scroll chat to bottom
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, [currentQuestionIdx, questions, isAiMuted]);

  const speakText = (text) => {
    window.speechSynthesis.cancel(); // Abort previous speaking
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Attempt to choose a clean natural voice
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice = voices.find(voice => voice.name.includes('Google') && voice.lang.startsWith('en')) || 
                        voices.find(voice => voice.lang.startsWith('en'));
    
    if (naturalVoice) utterance.voice = naturalVoice;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleMicToggle = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please type your answers instead.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSpeakerToggle = () => {
    if (isAiMuted) {
      setIsAiMuted(false);
      speakText(questions[currentQuestionIdx]);
    } else {
      window.speechSynthesis.cancel();
      setIsAiMuted(true);
    }
  };

  const handleNextSubmit = () => {
    // Save current answer
    const updatedAnswers = [...userAnswers];
    updatedAnswers[currentQuestionIdx] = currentAnswer.trim() || "(Answer skipped/provided silently)";
    setUserAnswers(updatedAnswers);

    // Stop listening if active
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    // Advance index or complete
    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setCurrentAnswer('');
    } else {
      // Completed last question!
      window.speechSynthesis.cancel();
      onInterviewComplete(updatedAnswers);
    }
  };

  const handleSkipQuestion = () => {
    const updatedAnswers = [...userAnswers];
    updatedAnswers[currentQuestionIdx] = "(Answer skipped)";
    setUserAnswers(updatedAnswers);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
      setCurrentAnswer('');
    } else {
      window.speechSynthesis.cancel();
      onInterviewComplete(updatedAnswers);
    }
  };

  // Formatting helpers for Timer
  const formatTime = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="interview-layout">
      {/* Sidebar Panel: Mandatory Camera and Instructions */}
      <div className="sidebar-panel">
        <WebcamStream onStatusChange={setIsCameraActive} />
        
        {/* Helper Panel */}
        <div className="glass-card glow-cyan" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
          <h4 style={{ fontSize: '15px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} style={{ color: 'var(--primary)' }} />
            Interview Tips
          </h4>
          <ul style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '16px' }}>
            <li>Speak clearly and maintain eye contact with the camera.</li>
            <li>Structure technical answers: State the definition, describe your direct approach, and name tools.</li>
            <li>Use the STAR method for behavioral questions.</li>
            <li>You can type to correct or add details to the transcribed speech before submitting.</li>
          </ul>
          
          <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
            <button onClick={onExitEarly} className="btn btn-danger" style={{ width: '100%', fontSize: '13px', padding: '10px' }}>
              Exit Interview Early
            </button>
          </div>
        </div>
      </div>

      {/* Main Panel: Interactive Chat Console */}
      <div className="console-panel">
        <div className="console-header">
          <div className="console-meta">
            <span className="console-title">{role} Simulator</span>
            <span className="console-timer">{formatTime(secondsElapsed)}</span>
          </div>

          <div className="progress-tracker">
            <div className="progress-labels">
              <span>Progress</span>
              <span>{currentQuestionIdx + 1} of {questions.length}</span>
            </div>
            <div className="progress-bar-container">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${((currentQuestionIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="console-messages">
          {/* History of previous questions & answers */}
          {questions.slice(0, currentQuestionIdx).map((q, idx) => (
            <React.Fragment key={idx}>
              <div className="message message-ai">
                <span className="message-label">AI Interviewer</span>
                <div className="message-bubble">{q}</div>
              </div>
              <div className="message message-user">
                <span className="message-label">You (Candidate)</span>
                <div className="message-bubble">{userAnswers[idx] || "(Skipped/Silent)"}</div>
              </div>
            </React.Fragment>
          ))}

          {/* Current Question */}
          <div className="message message-ai">
            <span className="message-label">
              AI Interviewer
              <button 
                onClick={handleSpeakerToggle} 
                className={`speaker-btn ${!isAiMuted ? 'active' : ''}`}
                style={{ border: 'none', background: 'none', padding: 0, width: 'auto', height: 'auto', marginLeft: '4px', cursor: 'pointer' }}
                title={isAiMuted ? "Unmute question voiceover" : "Mute question voiceover"}
              >
                {isAiMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            </span>
            <div className="message-bubble" style={{ borderLeft: '3px solid var(--primary)', fontWeight: '500' }}>
              {questions[currentQuestionIdx]}
            </div>
          </div>

          {/* User Spoken Text In-Progress Message bubble if listening */}
          {isListening && !currentAnswer && (
            <div className="message message-user animate-pulse">
              <span className="message-label">Speaking...</span>
              <div className="message-bubble" style={{ fontStyle: 'italic', background: 'rgba(99, 102, 241, 0.05)', color: 'var(--text-muted)' }}>
                Listening to your voice... start speaking.
              </div>
            </div>
          )}

          {currentAnswer && (
            <div className="message message-user">
              <span className="message-label">Your Live Draft</span>
              <div className="message-bubble" style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px dashed var(--primary-glow)', color: 'var(--text-primary)' }}>
                {currentAnswer}
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Console Action Panel (Enforces Camera constraint) */}
        <div className="console-input-area">
          {!isCameraActive ? (
            // Lock inputs if camera permission is missing
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '16px', backgroundColor: 'var(--danger-glow)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 'var(--radius-md)', color: 'var(--danger)', fontWeight: '600', fontSize: '14px' }}>
              <Video size={18} />
              <span>Inputs Locked: Camera & Mic permission required to talk or type.</span>
            </div>
          ) : (
            // Enable inputs when camera is running
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Voice status visualizer */}
              <div className="voice-status-bar">
                <div className="voice-indicator">
                  <button 
                    onClick={handleMicToggle} 
                    className={`mic-btn ${isListening ? 'active' : ''}`}
                    title={isListening ? "Stop Voice Transcription" : "Start Voice Transcription"}
                  >
                    {isListening ? <Mic size={20} /> : <MicOff size={20} />}
                  </button>
                  <span className={`voice-status-text ${isListening ? 'listening' : ''}`}>
                    {isListening ? "Voice Transcription Active" : "Voice transcription offline. Click mic to speak."}
                  </span>
                </div>
                
                <div className={`soundwave ${isListening ? 'active' : ''}`}>
                  <span className="soundwave-bar" />
                  <span className="soundwave-bar" />
                  <span className="soundwave-bar" />
                  <span className="soundwave-bar" />
                  <span className="soundwave-bar" />
                  <span className="soundwave-bar" />
                </div>
              </div>

              {/* Text / Typing area & navigation */}
              <div className="console-actions">
                <textarea 
                  className="console-textbox"
                  placeholder="Answer by voice above, or type your detailed response here..."
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleNextSubmit();
                    }
                  }}
                />
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button 
                    onClick={handleNextSubmit} 
                    className="btn btn-primary"
                    title="Submit and go to next question"
                  >
                    <Send size={16} />
                    <span>{currentQuestionIdx < questions.length - 1 ? 'Next' : 'Complete'}</span>
                  </button>
                  
                  <button 
                    onClick={handleSkipQuestion} 
                    className="btn btn-secondary"
                    style={{ fontSize: '11px', padding: '6px' }}
                  >
                    Skip Question
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
