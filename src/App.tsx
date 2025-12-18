/* eslint-disable @typescript-eslint/no-explicit-any */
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setResult(null);
      setError('');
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
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>File Fragment Classifier</h1>
        
        <form onSubmit={handleSubmit} className="upload-form">
          <input
            type="file"
            onChange={handleFileChange}
            accept="*/*"
            disabled={loading}
          />
          <button type="submit" disabled={!file || loading}>
            {loading ? 'Classifying...' : 'Classify File'}
          </button>
        </form>

        {error && (
          <div className="error">
            <p>❌ {error}</p>
          </div>
        )}

        {result && (
          <div className="results">
            <h2>Results for: {result.filename}</h2>
            <div className="predictions">
              {result.predictions.map((pred, idx) => (
                <div key={idx} className="prediction-card">
                  <span className="rank">#{idx + 1}</span>
                  <div className="pred-info">
                    <h3>{pred.class}</h3>
                    <div className="confidence-bar">
                      <div 
                        className="confidence-fill"
                        style={{ width: `${pred.confidence * 100}%` }}
                      />
                    </div>
                    <p>{(pred.confidence * 100).toFixed(2)}% confident</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;