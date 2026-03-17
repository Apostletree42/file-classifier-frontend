import React, { useState, useCallback } from 'react';
import axios from 'axios';
import ResultsPanel, { type PredictResult } from './components/ResultsPanel';
import HexViewer from './components/HexViewer';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const getFileIcon = (ext: string): string => {
  const icons: Record<string, string> = {
    pdf: '📕', doc: '📘', docx: '📘', txt: '📝',
    jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🎞️',
    mp3: '🎵', wav: '🎵', mp4: '🎬', avi: '🎬',
    zip: '📦', rar: '📦', exe: '⚙️', dll: '🔧',
    html: '🌐', css: '🎨', js: '💛', py: '🐍',
    java: '☕', cpp: '⚡', json: '📋', xml: '📰',
  };
  return icons[ext.toLowerCase()] || '📄';
};

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResult | null>(null);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [selectedOffset, setSelectedOffset] = useState<number | null>(null);

  const handleFileChange = useCallback((selectedFile: File) => {
    setFile(selectedFile);
    setResult(null);
    setError('');
    setSelectedOffset(null);
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  }, [handleFileChange]);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setError('Please select a file'); return; }

    setLoading(true);
    setError('');
    setResult(null);
    setSelectedOffset(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const resp = await axios.post<PredictResult>(
        `${API_URL}/api/predict`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      setResult(resp.data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || 'Prediction failed. Please try again.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartOver = () => {
    setFile(null);
    setResult(null);
    setError('');
    setSelectedOffset(null);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const hasResult = !!result;

  return (
    <div className="app">
      <div className="bg-grid" />
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      <div className="container classify-container">
        {/* ── Header ── */}
        <header className="header">
          <div className="header-top">
            <div className="logo-icon">
              <div className="logo-rings">
                <span className="ring ring-1" />
                <span className="ring ring-2" />
                <span className="ring ring-3" />
              </div>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="title-section">
              <h1 className="title">
                <span className="title-file">File</span>
                <span className="title-forensics">Forensics</span>
              </h1>
              <p className="tagline">
                <span className="tagline-icon">◈</span>
                Deep Learning Fragment Classifier
                <span className="tagline-icon">◈</span>
              </p>
            </div>
          </div>

          <div className="stats-bar">
            <div className="stat">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <polyline points="14,2 14,8 20,8" />
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">75</span>
                <span className="stat-label">File Types</span>
              </div>
            </div>

            <div className="stat-separator"><span className="separator-dot" /></div>

            <div className="stat">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">????%</span>
                <span className="stat-label">Accuracy</span>
              </div>
            </div>

            <div className="stat-separator"><span className="separator-dot" /></div>

            <div className="stat">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <path d="M3 9h18M9 21V9" />
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">All</span>
                <span className="stat-label">Blocks</span>
              </div>
            </div>
          </div>

          <div className="progress-steps">
            <div className={`step ${!hasResult ? 'active' : 'completed'}`}>
              <span className="step-num">1</span>
              <span className="step-label">Upload</span>
            </div>
            <div className="step-connector" />
            <div className={`step ${hasResult ? 'active' : ''}`}>
              <span className="step-num">2</span>
              <span className="step-label">Results</span>
            </div>
          </div>
        </header>

        {/* ── Main 2-column layout ── */}
        <main className="classify-layout">

          {/* Left: Upload panel */}
          <div className="classify-left">
            <div className="main-card">
              <form onSubmit={handlePredict} className="upload-form">
                <div
                  className={`dropzone ${dragActive ? 'dropzone--active' : ''} ${file ? 'dropzone--has-file' : ''} ${loading ? 'dropzone--loading' : ''}`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    id="file-input"
                    onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
                    accept="*/*"
                    disabled={loading}
                  />

                  {!file ? (
                    <label htmlFor="file-input" className="dropzone-content">
                      <div className="dropzone-icon">
                        <svg viewBox="0 0 64 64" fill="none">
                          <rect x="8" y="16" width="48" height="40" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
                          <path d="M32 28v20M24 36l8-8 8 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="dropzone-text">
                        <span className="dropzone-primary">Drop your file here</span>
                        <span className="dropzone-secondary">or <strong>browse</strong> to upload</span>
                      </div>
                      <div className="dropzone-formats">
                        Supports all file formats · Full file analysis
                      </div>
                    </label>
                  ) : (
                    <div className="file-preview">
                      <div className="file-preview-icon">
                        {getFileIcon(file.name.split('.').pop() || '')}
                      </div>
                      <div className="file-preview-info">
                        <span className="file-preview-name">{file.name}</span>
                        <span className="file-preview-meta">
                          {formatFileSize(file.size)} · Ready to analyze
                        </span>
                      </div>
                      <button
                        type="button"
                        className="file-remove-btn"
                        onClick={(e) => { e.preventDefault(); handleStartOver(); }}
                        disabled={loading}
                        aria-label="Remove file"
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {loading && (
                    <div className="loading-overlay">
                      <div className="loading-spinner">
                        <div className="spinner-ring" />
                        <div className="spinner-ring" />
                        <div className="spinner-ring" />
                      </div>
                      <span className="loading-text">Analyzing file...</span>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="alert alert--error">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="submit-btn"
                  disabled={!file || loading}
                >
                  <span className="btn-content">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8" />
                      <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                    </svg>
                    <span>{loading ? 'Analyzing...' : 'Predict File Type'}</span>
                  </span>
                  <div className="btn-shimmer" />
                </button>

                {hasResult && (
                  <button type="button" onClick={handleStartOver} className="start-over-link">
                    ← Analyze a different file
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Right: Results panel */}
          <div className="classify-right">
            {!loading && !result && (
              <div className="empty-result-panel">
                <div className="empty-result-icon">
                  <svg viewBox="0 0 64 64" fill="none">
                    <rect x="12" y="8" width="40" height="48" rx="4" stroke="currentColor" strokeWidth="2" />
                    <path d="M22 20h20M22 28h20M22 36h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="46" cy="46" r="10" fill="var(--color-bg)" stroke="currentColor" strokeWidth="2" />
                    <path d="M42 46l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="empty-result-text">
                  <span className="empty-result-title">Ready to Classify</span>
                  <span className="empty-result-subtitle">
                    Upload any file and click Predict — the model will analyze all blocks and show top‑5 predictions with per‑block breakdown and hex view.
                  </span>
                </div>
              </div>
            )}

            {loading && (
              <div className="classify-loading-state">
                <div className="loading-spinner">
                  <div className="spinner-ring" />
                  <div className="spinner-ring" />
                  <div className="spinner-ring" />
                </div>
                <span className="loading-text">Running deep learning inference...</span>
              </div>
            )}

            {result && !loading && (
              <>
                <ResultsPanel
                  result={result}
                  onBlockClick={setSelectedOffset}
                  selectedOffset={selectedOffset}
                />
                {selectedOffset !== null && file && (
                  <HexViewer file={file} byteOffset={selectedOffset} />
                )}
              </>
            )}
          </div>
        </main>

        <footer className="footer">
          <div className="footer-content">
            <div className="footer-brand">
              <span className="footer-logo">⚡</span>
              <span>Powered by LFCNN Deep Learning</span>
            </div>
            <div className="footer-tech">
              <span className="tech-badge">PyTorch</span>
              <span className="tech-badge">FastAPI</span>
              <span className="tech-badge">React</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
