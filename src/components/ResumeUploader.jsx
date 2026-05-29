import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js Worker to dynamically load the matching CDN version
const isV4 = pdfjsLib.version && pdfjsLib.version.startsWith('4');
const suffix = isV4 ? 'pdf.worker.min.mjs' : 'pdf.worker.min.js';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/${suffix}`;

export default function ResumeUploader({ onResumeParsed, parsedText }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileDetails, setFileDetails] = useState(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await processFile(file);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await processFile(file);
    }
  };

  const processFile = async (file) => {
    if (file.type !== "application/pdf") {
      setError("Please upload a PDF file. Other formats are not supported client-side.");
      return;
    }

    setLoading(true);
    setError('');
    setFileDetails({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB"
    });

    try {
      const arrayBuffer = await file.arrayBuffer();
      // Load the PDF document
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      let extractedText = '';
      const numPages = pdf.numPages;

      // Loop through pages to extract text
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        extractedText += pageText + '\n';
      }

      const trimmedText = extractedText.trim();
      if (!trimmedText) {
        throw new Error("No readable text found in PDF. It might be scanned or image-only.");
      }

      setFileDetails(prev => ({
        ...prev,
        pages: numPages,
        wordCount: trimmedText.split(/\s+/).length
      }));

      onResumeParsed(trimmedText);
    } catch (err) {
      console.error("PDF Parsing Error:", err);
      setError(err.message || "Failed to parse PDF resume. Ensure the file is not corrupted or scanned.");
      setFileDetails(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePasteSubmit = () => {
    const trimmed = pastedText.trim();
    if (!trimmed || trimmed.length < 100) {
      setError("Please paste a meaningful amount of text (at least 100 characters).");
      return;
    }
    
    setError('');
    setFileDetails({
      name: "Manually Pasted Text",
      size: "Custom Input",
      pages: 1,
      wordCount: trimmed.split(/\s+/).length
    });
    onResumeParsed(trimmed);
  };

  const triggerInputClick = () => {
    fileInputRef.current.click();
  };

  const resetUploader = () => {
    onResumeParsed('');
    setFileDetails(null);
    setError('');
    setPastedText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="glass-card glow-indigo">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Resume Analysis</h3>
        <button 
          onClick={() => { setPasteMode(!pasteMode); setError(''); }} 
          className="btn btn-secondary" 
          style={{ padding: '6px 12px', fontSize: '12px' }}
        >
          {pasteMode ? "Switch to PDF Upload" : "Switch to Paste Text"}
        </button>
      </div>

      {parsedText ? (
        // Extracted success state
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="uploader-success-card">
            <CheckCircle className="logo-icon" style={{ color: 'var(--success)', flexShrink: 0 }} size={24} />
            <div className="uploader-success-info">
              <p className="uploader-success-title">Resume parsed successfully!</p>
              <p className="uploader-success-meta">
                {fileDetails?.name} • {fileDetails?.wordCount} words {fileDetails?.pages ? `• ${fileDetails?.pages} pages` : ''}
              </p>
            </div>
            <button 
              onClick={resetUploader} 
              className="btn btn-secondary"
              style={{ padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Reset and upload another"
            >
              <RefreshCw size={14} />
            </button>
          </div>
          
          <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', marginBottom: '6px' }}>
              Preview (First 300 Characters)
            </p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              "{parsedText}"
            </p>
          </div>
        </div>
      ) : pasteMode ? (
        // Paste Text Area
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <textarea
            className="form-input"
            style={{ minHeight: '140px', fontSize: '14px', fontFamily: 'var(--font-sans)', resize: 'vertical' }}
            placeholder="Paste the plain text of your resume here. Ensure you include key details like your previous jobs, projects, and technical skills..."
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
          />
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)', fontSize: '13px', fontWeight: '500' }}>
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}
          <button onClick={handlePasteSubmit} className="btn btn-primary" style={{ width: '100%' }}>
            Confirm Starch Text
          </button>
        </div>
      ) : (
        // Drag and Drop PDF Uploader
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="application/pdf"
            style={{ display: 'none' }}
          />
          
          <div
            className={`drop-zone ${isDragActive ? 'active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={triggerInputClick}
          >
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <div className="loader-spinner" style={{ width: '32px', height: '32px' }}></div>
                <p className="drop-zone-title">Parsing PDF contents...</p>
                <p className="drop-zone-desc">Reading text layers client-side</p>
              </div>
            ) : (
              <>
                <Upload className="drop-zone-icon" size={40} />
                <p className="drop-zone-title">Upload your PDF resume</p>
                <p className="drop-zone-desc">Drag and drop or click to browse</p>
              </>
            )}
          </div>
          
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)', fontSize: '13px', fontWeight: '500', marginTop: '4px' }}>
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
