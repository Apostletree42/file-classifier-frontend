import React, { useState, useCallback } from 'react';
import axios from 'axios';
import './App.css';

interface Prediction {
  class: string;
  confidence: number;
  class_id: number;
}

interface PredictionResponse {
  filename: string;
  predictions: Prediction[];
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// File type icons mapping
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
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = useCallback((selectedFile: File) => {
    setFile(selectedFile);
    setResult(null);
    setError('');
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a file');
      return;
    }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post<PredictionResponse>(
        `${API_URL}/predict`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      setResult(response.data);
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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="app">
      {/* Animated background elements */}
      <div className="bg-grid" />
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />
      
      <div className="container">
        {/* Header Section */}
        <header className="header">
          <div className="header-top">
            <div className="logo-icon">
              <div className="logo-rings">
                <span className="ring ring-1" />
                <span className="ring ring-2" />
                <span className="ring ring-3" />
              </div>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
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
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                  <polyline points="14,2 14,8 20,8"/>
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">75</span>
                <span className="stat-label">File Types</span>
              </div>
            </div>
            
            <div className="stat-separator">
              <span className="separator-dot" />
            </div>
            
            <div className="stat">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">67%</span>
                <span className="stat-label">Accuracy</span>
              </div>
            </div>
            
            <div className="stat-separator">
              <span className="separator-dot" />
            </div>
            
            <div className="stat">
              <div className="stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <path d="M3 9h18M9 21V9"/>
                </svg>
              </div>
              <div className="stat-content">
                <span className="stat-value">512B</span>
                <span className="stat-label">Fragment</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Card */}
        <main className="main-card">
          <form onSubmit={handleSubmit} className="upload-form">
            {/* Upload Zone */}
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
                      <rect x="8" y="16" width="48" height="40" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2"/>
                      <path d="M32 28v20M24 36l8-8 8 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div className="dropzone-text">
                    <span className="dropzone-primary">Drop your file here</span>
                    <span className="dropzone-secondary">or <strong>browse</strong> to upload</span>
                  </div>
                  <div className="dropzone-formats">
                    Supports all file formats • Binary fragment analysis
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
                      {formatFileSize(file.size)} • Ready to analyze
                    </span>
                  </div>
                  <button
                    type="button"
                    className="file-remove-btn"
                    onClick={(e) => { e.preventDefault(); setFile(null); setResult(null); }}
                    disabled={loading}
                    aria-label="Remove file"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              )}

              {/* Loading overlay */}
              {loading && (
                <div className="loading-overlay">
                  <div className="loading-spinner">
                    <div className="spinner-ring" />
                    <div className="spinner-ring" />
                    <div className="spinner-ring" />
                  </div>
                  <span className="loading-text">Analyzing binary patterns...</span>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="submit-btn"
              disabled={!file || loading}
            >
              <span className="btn-content">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
                </svg>
                <span>{loading ? 'Processing...' : 'Classify File Type'}</span>
              </span>
              <div className="btn-shimmer" />
            </button>
          </form>

          {/* Error State */}
          {error && (
            <div className="alert alert--error">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01" strokeLinecap="round"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Results Modal */}
          {result && (
            <div className="modal-overlay" onClick={() => setResult(null)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <button 
                  className="modal-close" 
                  onClick={() => setResult(null)}
                  aria-label="Close results"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
                  </svg>
                </button>

                <div className="modal-header">
                  <div className="modal-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                      <polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                  </div>
                  <h2>Analysis Complete</h2>
                  <div className="modal-file-badge">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                      <polyline points="14,2 14,8 20,8"/>
                    </svg>
                    <span>{result.filename}</span>
                  </div>
                </div>

                <div className="modal-body">
                  <div className="top-prediction">
                    <span className="top-label">Best Match</span>
                    <div className="top-result">
                      <span className="top-icon">{getFileIcon(result.predictions[0]?.class || '')}</span>
                      <span className="top-ext">.{result.predictions[0]?.class}</span>
                      <span className="top-confidence">{(result.predictions[0]?.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </div>

                  <div className="other-predictions">
                    <span className="other-label">Other Possibilities</span>
                    <div className="predictions-list">
                      {result.predictions.slice(1, 5).map((pred, idx) => (
                        <div key={idx} className="prediction-row">
                          <div className="prediction-row-left">
                            <span className="row-rank">#{idx + 2}</span>
                            <span className="row-icon">{getFileIcon(pred.class)}</span>
                            <span className="row-ext">.{pred.class}</span>
                          </div>
                          <div className="prediction-row-right">
                            <div className="row-bar">
                              <div 
                                className="row-bar-fill"
                                style={{ width: `${pred.confidence * 100}%` }}
                              />
                            </div>
                            <span className="row-confidence">{(pred.confidence * 100).toFixed(1)}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 16v-4M12 8h.01" strokeLinecap="round"/>
                  </svg>
                  <span>Based on first 512 bytes • LFCNN1 Architecture</span>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="footer">
          <div className="footer-content">
            <div className="footer-brand">
              <span className="footer-logo">⚡</span>
              <span>Powered by LFCNN1 Deep Learning</span>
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