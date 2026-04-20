import React, { useState, useRef } from 'react';
import axios from 'axios';
import { useQuiz } from '../context/QuizContext';

export default function HomePage({ onStart }) {
  const { setUploadInfo, setQuestions, resetQuiz } = useQuiz();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const [uploadMeta, setUploadMeta] = useState(null);
  const [error, setError] = useState('');
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const fileRef = useRef();

  const handleFile = async (file) => {
    if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid PDF file.');
      return;
    }
    setError('');
    setUploading(true);
    setUploadDone(false);
    resetQuiz();

    const form = new FormData();
    form.append('file', file);

    try {
      const { data } = await axios.post('/upload-pdf', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadMeta(data);
      setUploadInfo(data);
      setUploadDone(true);
    } catch (e) {
      setError(e.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleStartQuiz = async () => {
    setLoadingQuiz(true);
    setError('');
    try {
      const { data } = await axios.get('/generate-quiz');
      setQuestions(data.questions);
      onStart();
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load quiz.');
    } finally {
      setLoadingQuiz(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div className="home-page">
      <div className="hero-section">
        <div className="brand-badge">AI-POWERED</div>
        <h1 className="hero-title">
          PDF → MCQ<br />
          <span className="accent">Quiz Generator</span>
        </h1>
        <p className="hero-sub">
          Upload any PDF with questions &amp; answers.<br />
          We'll transform them into an interactive multiple-choice quiz — instantly.
        </p>
      </div>

      <div className="upload-zone-wrapper">
        <div
          className={`upload-zone ${dragging ? 'drag-over' : ''} ${uploadDone ? 'upload-success' : ''} ${uploading ? 'uploading' : ''}`}
          onClick={() => !uploading && fileRef.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {uploading ? (
            <div className="upload-state">
              <div className="spinner-ring"></div>
              <p className="state-title">Processing PDF…</p>
              <p className="state-sub">Extracting questions and generating options</p>
            </div>
          ) : uploadDone ? (
            <div className="upload-state">
              <div className="check-icon">✓</div>
              <p className="state-title">{uploadMeta?.filename}</p>
              <p className="state-sub">
                <strong>{uploadMeta?.total_questions}</strong> questions detected
              </p>
              <p className="reupload-hint">Click to upload a different PDF</p>
            </div>
          ) : (
            <div className="upload-state">
              <div className="upload-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
              </div>
              <p className="state-title">Drop your PDF here</p>
              <p className="state-sub">or click to browse · PDF files only</p>
            </div>
          )}
        </div>

        {error && (
          <div className="error-banner">
            <span>⚠</span> {error}
          </div>
        )}

        <button
          className="start-btn"
          disabled={!uploadDone || loadingQuiz}
          onClick={handleStartQuiz}
        >
          {loadingQuiz ? (
            <><span className="btn-spinner"></span> Loading Quiz…</>
          ) : (
            <><span className="btn-icon">▶</span> Start Quiz</>
          )}
        </button>
      </div>

      <div className="features-row">
        {[
          { icon: '⚡', label: 'Instant', desc: 'Process 500+ questions in seconds' },
          { icon: '🧠', label: 'Smart', desc: 'Logical distractors from actual content' },
          { icon: '📊', label: 'Results', desc: 'Detailed score breakdown after quiz' },
        ].map(f => (
          <div className="feature-card" key={f.label}>
            <span className="feat-icon">{f.icon}</span>
            <strong>{f.label}</strong>
            <span>{f.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
