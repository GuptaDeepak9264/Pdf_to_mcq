import React, { useState } from 'react';
import axios from 'axios';
import { useQuiz } from '../context/QuizContext';

export default function QuizPage({ onFinish }) {
  const { questions, answers, setAnswers, setResults, uploadInfo } = useQuiz();
  const [current, setCurrent] = useState(0);
  const [localAnswers, setLocalAnswers] = useState(Array(questions.length).fill(null));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const total = questions.length;
  const q = questions[current];
  const progress = ((current + 1) / total) * 100;
  const answered = localAnswers.filter(a => a !== null).length;

  const selectOption = (idx) => {
    const updated = [...localAnswers];
    updated[current] = idx;
    setLocalAnswers(updated);
  };

  const goNext = () => {
    if (current < total - 1) setCurrent(c => c + 1);
  };

  const goPrev = () => {
    if (current > 0) setCurrent(c => c - 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { data } = await axios.post('/submit-answers', { answers: localAnswers });
      setAnswers(localAnswers);
      setResults(data);
      onFinish();
    } catch (e) {
      setError(e.response?.data?.detail || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const unanswered = localAnswers.filter(a => a === null).length;
  const isLast = current === total - 1;

  return (
    <div className="quiz-page">
      {/* Header bar */}
      <div className="quiz-header">
        <div className="quiz-meta">
          <span className="quiz-filename">{uploadInfo?.filename}</span>
          <span className="quiz-answered">{answered}/{total} answered</span>
        </div>
        <div className="progress-bar-wrap">
          <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="progress-label">
          Question <strong>{current + 1}</strong> of <strong>{total}</strong>
        </div>
      </div>

      {/* Question card */}
      <div className="question-card">
        <div className="q-number">Q{current + 1}</div>
        <div className="q-text">{q.question}</div>

        <div className="options-list">
          {q.options.map((opt, idx) => {
            const selected = localAnswers[current] === idx;
            return (
              <button
                key={idx}
                className={`option-btn ${selected ? 'selected' : ''}`}
                onClick={() => selectOption(idx)}
              >
                <span className="option-letter">{String.fromCharCode(65 + idx)}</span>
                <span className="option-text">{opt}</span>
                {selected && <span className="option-check">●</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div className="quiz-nav">
        <button className="nav-btn prev-btn" onClick={goPrev} disabled={current === 0}>
          ← Prev
        </button>

        <div className="dot-navigator">
          {questions.map((_, i) => (
            <button
              key={i}
              className={`dot ${i === current ? 'dot-current' : localAnswers[i] !== null ? 'dot-done' : ''}`}
              onClick={() => setCurrent(i)}
              title={`Q${i + 1}`}
            />
          ))}
        </div>

        {isLast ? (
          <button
            className="nav-btn submit-btn"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting…' : `Submit (${unanswered} left)`}
          </button>
        ) : (
          <button className="nav-btn next-btn" onClick={goNext}>
            Next →
          </button>
        )}
      </div>

      {error && <div className="error-banner"><span>⚠</span> {error}</div>}
    </div>
  );
}
