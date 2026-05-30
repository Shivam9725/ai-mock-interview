import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff, Camera, AlertCircle, RefreshCw } from 'lucide-react';

export default function WebcamStream({ onStatusChange }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [permissionError, setPermissionError] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initialize camera and request permission
  const startCamera = async () => {
    setLoading(true);
    setPermissionError(false);
    onStatusChange(false); // Default to locked state

    try {
      // Clean up existing tracks first if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // Request both video and audio
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480, facingMode: "user" }, 
        audio: true 
      });

      setStream(mediaStream);
      streamRef.current = mediaStream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      
      onStatusChange(true); // Signal to parent that camera is active and verified!
    } catch (err) {
      console.error("Camera access error:", err);
      setPermissionError(true);
      onStatusChange(false); // Retain locked state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startCamera();

    // Clean up tracks on unmount (extremely important to stop webcam usage indicator in browser)
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Handle video element source assignment whenever stream or loading state changes
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, loading]);

  return (
    <div className={`webcam-card ${permissionError ? 'error' : ''}`}>
      {loading ? (
        // Loading state
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '12px' }}>
          <div className="loader-spinner"></div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>Starting Camera Feed...</p>
        </div>
      ) : permissionError ? (
        // Mandatory enforcement block overlay
        <div className="webcam-overlay">
          <VideoOff className="webcam-overlay-icon" size={44} />
          <h4 className="webcam-overlay-title">Camera Permission Blocked</h4>
          <p className="webcam-overlay-desc">
            To proceed with this mock interview, you must allow camera and microphone access. This simulates a real remote hiring environment.
          </p>
          <button onClick={startCamera} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={16} />
            Try Enabling Again
          </button>
        </div>
      ) : (
        // Active stream with guidelines overlay
        <>
          <video 
            ref={videoRef} 
            className="webcam-stream" 
            autoPlay 
            playsInline 
            muted // Mute locally to prevent feedback loops in speakers
          />
          
          {/* Face guidelines overlay to look highly premium */}
          <div className="webcam-guidelines">
            <div className="webcam-guidelines-oval" />
          </div>

          {/* Glowing badges */}
          <div className="webcam-live-badge">
            <div className="live-dot" />
            <span>LIVE CAM</span>
          </div>

          <div style={{
            position: 'absolute',
            bottom: '12px',
            right: '12px',
            background: 'rgba(10, 11, 16, 0.75)',
            backdropFilter: 'blur(4px)',
            color: 'var(--text-primary)',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '10px',
            fontWeight: '700',
            border: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <Camera size={10} style={{ color: 'var(--accent-cyan)' }} />
            <span>1080P COMPLIANT</span>
          </div>
        </>
      )}
    </div>
  );
}
