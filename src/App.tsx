import React, { useState, useCallback, useMemo } from 'react';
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

interface ByteExtractResponse {
  filename: string;
  original_size: number;
  fragment_size: number;
  bytes: number[];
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

// Friendly Byte Editor Component
interface ByteEditorProps {
  bytes: number[];
  originalBytes: number[];
  onBytesChange: (bytes: number[]) => void;
  onPredict: () => void;
  onReset: () => void;
  loading: boolean;
  filename: string;
}

const ByteEditor: React.FC<ByteEditorProps> = ({ 
  bytes, 
  originalBytes,
  onBytesChange, 
  onPredict, 
  onReset,
  loading,
  filename 
}) => {
  const [corruptionLevel, setCorruptionLevel] = useState(0);
  const [corruptionType, setCorruptionType] = useState<'random' | 'flip' | 'zero' | 'shuffle'>('random');
  const [targetRegion, setTargetRegion] = useState<'all' | 'header' | 'middle' | 'end'>('all');

  // Calculate how different current bytes are from original
  const changeStats = useMemo(() => {
    let changed = 0;
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] !== originalBytes[i]) {
        changed++;
      }
    }
    return {
      changedBytes: changed,
      changePercent: ((changed / bytes.length) * 100).toFixed(1),
    };
  }, [bytes, originalBytes]);

  // Get region indices
  const getRegionIndices = (region: typeof targetRegion): [number, number] => {
    switch (region) {
      case 'header': return [0, 64];
      case 'middle': return [192, 320];
      case 'end': return [448, 512];
      default: return [0, 512];
    }
  };

  // Apply corruption based on slider
  const applyCorruption = (level: number) => {
    setCorruptionLevel(level);
    
    if (level === 0) {
      onBytesChange([...originalBytes]);
      return;
    }

    const newBytes = [...originalBytes];
    const [start, end] = getRegionIndices(targetRegion);
    const regionSize = end - start;
    const bytesToCorrupt = Math.floor((level / 100) * regionSize);
    
    const indices = Array.from({ length: regionSize }, (_, i) => start + i)
      .sort(() => Math.random() - 0.5)
      .slice(0, bytesToCorrupt);

    indices.forEach(idx => {
      switch (corruptionType) {
        case 'random':
          newBytes[idx] = Math.floor(Math.random() * 256);
          break;
        case 'flip':
          newBytes[idx] = newBytes[idx] ^ 0xFF;
          break;
        case 'zero':
          newBytes[idx] = 0;
          break;
        case 'shuffle':
          { const swapIdx = indices[Math.floor(Math.random() * indices.length)];
          [newBytes[idx], newBytes[swapIdx]] = [newBytes[swapIdx], newBytes[idx]];
          break; }
      }
    });

    onBytesChange(newBytes);
  };

  // Quick corruption presets
  const applyPreset = (preset: 'light' | 'medium' | 'heavy' | 'destroy') => {
    const levels = { light: 5, medium: 25, heavy: 50, destroy: 90 };
    applyCorruption(levels[preset]);
  };

  // Visual byte representation (simplified view)
  const visualBlocks = useMemo(() => {
    const blockSize = 16;
    const blocks = [];
    for (let i = 0; i < bytes.length; i += blockSize) {
      const blockBytes = bytes.slice(i, i + blockSize);
      const origBlockBytes = originalBytes.slice(i, i + blockSize);
      
      let changedCount = 0;
      let avgValue = 0;
      blockBytes.forEach((b, idx) => {
        avgValue += b;
        if (b !== origBlockBytes[idx]) changedCount++;
      });
      avgValue /= blockSize;

      blocks.push({
        index: i / blockSize,
        avgValue,
        changedCount,
        changePercent: (changedCount / blockSize) * 100
      });
    }
    return blocks;
  }, [bytes, originalBytes]);

  const handleReset = () => {
    setCorruptionLevel(0);
    onReset();
  };

  return (
    <div className="byte-editor-friendly">
      {/* File Info Header */}
      <div className="editor-file-info">
        <div className="file-info-icon">📄</div>
        <div className="file-info-details">
          <span className="file-info-name">{filename}</span>
          <span className="file-info-size">512-byte fragment extracted</span>
        </div>
        <div className="file-info-status">
          {changeStats.changedBytes > 0 ? (
            <span className="status-modified">
              <span className="status-dot modified" />
              {changeStats.changePercent}% modified
            </span>
          ) : (
            <span className="status-original">
              <span className="status-dot original" />
              Original
            </span>
          )}
        </div>
      </div>

      {/* Visual Byte Map */}
      <div className="byte-visual-section">
        <div className="section-header">
          <h3>Fragment Visualization</h3>
          <span className="section-hint">Each block = 16 bytes</span>
        </div>
        <div className="byte-visual-map">
          {visualBlocks.map((block) => (
            <div
              key={block.index}
              className={`visual-block ${block.changePercent > 0 ? 'modified' : ''}`}
              style={{
                '--intensity': block.avgValue / 255,
                '--change-intensity': block.changePercent / 100
              } as React.CSSProperties}
              title={`Bytes ${block.index * 16}-${block.index * 16 + 15}\n${block.changedCount} bytes modified`}
            >
              {block.changePercent > 50 && <span className="block-warning">!</span>}
            </div>
          ))}
        </div>
        <div className="byte-visual-legend">
          <div className="legend-item">
            <span className="legend-color original" />
            <span>Original</span>
          </div>
          <div className="legend-item">
            <span className="legend-color modified" />
            <span>Modified</span>
          </div>
          <div className="legend-regions">
            <span className="region-label header">Header</span>
            <span className="region-label middle">Middle</span>
            <span className="region-label end">End</span>
          </div>
        </div>
      </div>

      {/* Corruption Controls */}
      <div className="corruption-section">
        <div className="section-header">
          <h3>🎛️ Corruption Controls</h3>
          <span className="section-hint">Test classifier robustness</span>
        </div>

        {/* Quick Presets */}
        <div className="preset-buttons">
          <button 
            className={`preset-btn ${corruptionLevel === 0 ? 'active' : ''}`}
            onClick={handleReset}
          >
            <span className="preset-icon">✨</span>
            <span className="preset-label">Original</span>
          </button>
          <button 
            className={`preset-btn ${corruptionLevel > 0 && corruptionLevel <= 10 ? 'active' : ''}`}
            onClick={() => applyPreset('light')}
          >
            <span className="preset-icon">🌤️</span>
            <span className="preset-label">Light</span>
            <span className="preset-value">5%</span>
          </button>
          <button 
            className={`preset-btn ${corruptionLevel > 10 && corruptionLevel <= 35 ? 'active' : ''}`}
            onClick={() => applyPreset('medium')}
          >
            <span className="preset-icon">⛅</span>
            <span className="preset-label">Medium</span>
            <span className="preset-value">25%</span>
          </button>
          <button 
            className={`preset-btn ${corruptionLevel > 35 && corruptionLevel <= 70 ? 'active' : ''}`}
            onClick={() => applyPreset('heavy')}
          >
            <span className="preset-icon">🌧️</span>
            <span className="preset-label">Heavy</span>
            <span className="preset-value">50%</span>
          </button>
          <button 
            className={`preset-btn danger ${corruptionLevel > 70 ? 'active' : ''}`}
            onClick={() => applyPreset('destroy')}
          >
            <span className="preset-icon">💥</span>
            <span className="preset-label">Destroy</span>
            <span className="preset-value">90%</span>
          </button>
        </div>

        {/* Fine-tune Slider */}
        <div className="slider-control">
          <div className="slider-header">
            <span className="slider-label">Corruption Amount</span>
            <span className="slider-value">{corruptionLevel}%</span>
          </div>
          <div className="slider-wrapper">
            <input
              type="range"
              min="0"
              max="100"
              value={corruptionLevel}
              onChange={(e) => applyCorruption(Number(e.target.value))}
              className="corruption-slider"
            />
            <div 
              className="slider-fill" 
              style={{ width: `${corruptionLevel}%` }}
            />
          </div>
          <div className="slider-marks">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Corruption Options */}
        <div className="corruption-options">
          <div className="option-group">
            <span className="option-label">Corruption Type</span>
            <div className="option-buttons">
              <button 
                className={`option-btn ${corruptionType === 'random' ? 'active' : ''}`}
                onClick={() => { setCorruptionType('random'); applyCorruption(corruptionLevel); }}
                title="Replace with random bytes"
              >
                🎲 Random
              </button>
              <button 
                className={`option-btn ${corruptionType === 'flip' ? 'active' : ''}`}
                onClick={() => { setCorruptionType('flip'); applyCorruption(corruptionLevel); }}
                title="Flip all bits (XOR 0xFF)"
              >
                🔄 Bit Flip
              </button>
              <button 
                className={`option-btn ${corruptionType === 'zero' ? 'active' : ''}`}
                onClick={() => { setCorruptionType('zero'); applyCorruption(corruptionLevel); }}
                title="Set bytes to zero"
              >
                0️⃣ Zero Out
              </button>
              <button 
                className={`option-btn ${corruptionType === 'shuffle' ? 'active' : ''}`}
                onClick={() => { setCorruptionType('shuffle'); applyCorruption(corruptionLevel); }}
                title="Shuffle byte positions"
              >
                🔀 Shuffle
              </button>
            </div>
          </div>

          <div className="option-group">
            <span className="option-label">Target Region</span>
            <div className="option-buttons">
              <button 
                className={`option-btn ${targetRegion === 'all' ? 'active' : ''}`}
                onClick={() => { setTargetRegion('all'); applyCorruption(corruptionLevel); }}
              >
                📋 All
              </button>
              <button 
                className={`option-btn ${targetRegion === 'header' ? 'active' : ''}`}
                onClick={() => { setTargetRegion('header'); applyCorruption(corruptionLevel); }}
                title="First 64 bytes - file signatures"
              >
                🏷️ Header
              </button>
              <button 
                className={`option-btn ${targetRegion === 'middle' ? 'active' : ''}`}
                onClick={() => { setTargetRegion('middle'); applyCorruption(corruptionLevel); }}
              >
                📍 Middle
              </button>
              <button 
                className={`option-btn ${targetRegion === 'end' ? 'active' : ''}`}
                onClick={() => { setTargetRegion('end'); applyCorruption(corruptionLevel); }}
              >
                🔚 End
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="stat-card">
          <span className="stat-card-value">{changeStats.changedBytes}</span>
          <span className="stat-card-label">Bytes Changed</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-value">{changeStats.changePercent}%</span>
          <span className="stat-card-label">Modification</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-value">{512 - changeStats.changedBytes}</span>
          <span className="stat-card-label">Unchanged</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="editor-actions">
        <button onClick={handleReset} className="action-btn action-btn--secondary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8"/>
            <path d="M21 3v5h-5"/>
            <path d="M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16"/>
            <path d="M8 16H3v5"/>
          </svg>
          Reset
        </button>
        <button 
          onClick={onPredict} 
          className="action-btn action-btn--primary"
          disabled={loading}
        >
          {loading ? (
            <>
              <div className="btn-spinner" />
              Analyzing...
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
              </svg>
              Classify Fragment
            </>
          )}
        </button>
      </div>
    </div>
  );
};

// App State Types
type AppState = 'upload' | 'edit' | 'result';

function App() {
  const [appState, setAppState] = useState<AppState>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [filename, setFilename] = useState<string>('');
  const [originalBytes, setOriginalBytes] = useState<number[]>([]);
  const [editedBytes, setEditedBytes] = useState<number[]>([]);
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

  const handleExtractBytes = async (e: React.FormEvent) => {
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
      const response = await axios.post<ByteExtractResponse>(
        `${API_URL}/extract-bytes`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      
      setFilename(response.data.filename);
      setOriginalBytes(response.data.bytes);
      setEditedBytes([...response.data.bytes]);
      setAppState('edit');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || 'Failed to extract bytes. Please try again.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePredict = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.post<PredictionResponse>(
        `${API_URL}/predict-bytes`,
        {
          bytes: editedBytes,
          filename: filename
        }
      );
      setResult(response.data);
      setAppState('result');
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

  const handleReset = () => {
    setEditedBytes([...originalBytes]);
  };

  const handleBackToEdit = () => {
    setResult(null);
    setAppState('edit');
  };

  const handleStartOver = () => {
    setFile(null);
    setFilename('');
    setOriginalBytes([]);
    setEditedBytes([]);
    setResult(null);
    setError('');
    setAppState('upload');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="app">
      <div className="bg-grid" />
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />
      
      <div className="container">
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

          <div className="progress-steps">
            <div className={`step ${appState === 'upload' ? 'active' : ''} ${appState !== 'upload' ? 'completed' : ''}`}>
              <span className="step-num">1</span>
              <span className="step-label">Upload</span>
            </div>
            <div className="step-connector" />
            <div className={`step ${appState === 'edit' ? 'active' : ''} ${appState === 'result' ? 'completed' : ''}`}>
              <span className="step-num">2</span>
              <span className="step-label">Corrupt</span>
            </div>
            <div className="step-connector" />
            <div className={`step ${appState === 'result' ? 'active' : ''}`}>
              <span className="step-num">3</span>
              <span className="step-label">Results</span>
            </div>
          </div>
        </header>

        <main className="main-card">
          {appState === 'upload' && (
            <form onSubmit={handleExtractBytes} className="upload-form">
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
                        {formatFileSize(file.size)} • Ready to extract
                      </span>
                    </div>
                    <button
                      type="button"
                      className="file-remove-btn"
                      onClick={(e) => { e.preventDefault(); setFile(null); }}
                      disabled={loading}
                      aria-label="Remove file"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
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
                    <span className="loading-text">Extracting fragment...</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="submit-btn"
                disabled={!file || loading}
              >
                <span className="btn-content">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                    <path d="M12 18v-6M9 15l3-3 3 3"/>
                  </svg>
                  <span>{loading ? 'Extracting...' : 'Extract 512-Byte Fragment'}</span>
                </span>
                <div className="btn-shimmer" />
              </button>
            </form>
          )}

          {appState === 'edit' && (
            <>
              <ByteEditor
                bytes={editedBytes}
                originalBytes={originalBytes}
                onBytesChange={setEditedBytes}
                onPredict={handlePredict}
                onReset={handleReset}
                loading={loading}
                filename={filename}
              />
              <button onClick={handleStartOver} className="start-over-link">
                ← Start over with different file
              </button>
            </>
          )}

          {error && (
            <div className="alert alert--error">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4M12 16h.01" strokeLinecap="round"/>
              </svg>
              <span>{error}</span>
            </div>
          )}

          {result && appState === 'result' && (
            <div className="results-panel">
              <div className="results-header">
                <div className="results-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <h2>Analysis Complete</h2>
                <div className="results-file-badge">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                  </svg>
                  <span>{result.filename}</span>
                </div>
              </div>

              <div className="results-body">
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

              <div className="results-footer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4M12 8h.01" strokeLinecap="round"/>
                </svg>
                <span>Based on modified fragment • LFCNN1 Architecture</span>
              </div>

              <div className="results-actions">
                <button onClick={handleBackToEdit} className="action-btn action-btn--secondary">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 17l-5-5 5-5M17 17l-5-5 5-5"/>
                  </svg>
                  Back to Editor
                </button>
                <button onClick={handleStartOver} className="action-btn action-btn--primary">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                    <polyline points="14,2 14,8 20,8"/>
                    <path d="M12 18v-6M9 15l3-3 3 3"/>
                  </svg>
                  Analyze New File
                </button>
              </div>
            </div>
          )}
        </main>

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