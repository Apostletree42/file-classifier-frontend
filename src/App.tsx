import React, { useState } from 'react';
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

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = (selectedFile: File) => {
    setFile(selectedFile);
    setResult(null);
    setError('');
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <div className="container">
        <div className="header">
          <div className="icon">🔍</div>
          <h1>File Fragment Classifier</h1>
          <p className="subtitle">AI-powered file type detection from binary fragments</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit}>
            <div
              className={`dropzone ${dragActive ? 'active' : ''} ${file ? 'has-file' : ''}`}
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
                style={{ display: 'none' }}
              />
              
              {!file ? (
                <label htmlFor="file-input" className="dropzone-label">
                  <div className="upload-icon">📁</div>
                  <p className="dropzone-text">
                    <strong>Click to upload</strong> or drag and drop
                  </p>
                  <p className="dropzone-hint">Any file type supported</p>
                </label>
              ) : (
                <div className="file-selected">
                  <div className="file-icon">📄</div>
                  <div className="file-info">
                    <p className="file-name">{file.name}</p>
                    <p className="file-size">{(file.size / 1024).toFixed(2)} KB</p>
                  </div>
                  <button
                    type="button"
                    className="remove-btn"
                    onClick={() => setFile(null)}
                    disabled={loading}
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="classify-btn"
              disabled={!file || loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Analyzing...
                </>
              ) : (
                <>
                  <span>🚀</span>
                  Classify File
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="alert error">
              <span>⚠️</span>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div className="results">
              <div className="results-header">
                <h2>Classification Results</h2>
                <span className="badge">{result.filename}</span>
              </div>
              
              <div className="predictions">
                {result.predictions.map((pred, idx) => (
                  <div key={idx} className="prediction-item">
                    <div className="prediction-rank">
                      <span className="rank-number">#{idx + 1}</span>
                    </div>
                    
                    <div className="prediction-content">
                      <div className="prediction-header">
                        <span className="file-type">.{pred.class}</span>
                        <span className="confidence-value">
                          {(pred.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${pred.confidence * 100}%`,
                            backgroundColor: idx === 0 ? '#10b981' : idx === 1 ? '#3b82f6' : '#6366f1'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="info-box">
                <p>ℹ️ Analysis based on first 512 bytes of file</p>
              </div>
            </div>
          )}
        </div>

        <footer className="footer">
          <p>Powered by LFCNN1 Deep Learning Model</p>
        </footer>
      </div>
    </div>
  );
}

export default App;