import React, { useState } from 'react';
import axios from 'axios';
import { useQuiz } from '../context/QuizContext';

export default function ResultPage({ onRestart }) {
  const { results, uploadInfo, resetQuiz } = useQuiz();
  const [filter, setFilter] = useState('all'); // all | correct | wrong
  const [expandedId, setExpandedId] = useState(null);

  if (!results) return null;

  const { score, total, percentage, results: qResults } = results;

  const filtered = qResults.filter(r => {
    if (filter === 'correct') return r.is_correct;
    if (filter === 'wrong') return !r.is_correct;
    return true;
  });

  const getGrade = () => {
    if (percentage >= 90) return { label: 'Excellent!', color: '#00e5a0', emoji: '🏆' };
    if (percentage >= 70) return { label: 'Good Job!', color: '#4fc3f7', emoji: '🎯' };
    if (percentage >= 50) return { label: 'Keep Practicing', color: '#ffd54f', emoji: '📚' };
    return { label: 'Needs Improvement', color: '#ff6b6b', emoji: '💪' };
  };

  const grade = getGrade();

  const handleRestart = async () => {
    try { await axios.delete('/reset'); } catch {}
    resetQuiz();
    onRestart();
  };

  return (
    <div className="result-page">
      {/* Score hero */}
      <div className="score-hero">
        <div className="grade-emoji">{grade.emoji}</div>
        <h2 className="grade-label" style={{ color: grade.color }}>{grade.label}</h2>

        <div className="score-ring-wrap">
          <svg className="score-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#2a2a3a" strokeWidth="10"/>
            <circle
              cx="60" cy="60" r="52"
              fill="none"
              stroke={grade.color}
              strokeWidth="10"
              strokeDasharray={`${2 * Math.PI * 52}`}
              strokeDashoffset={`${2 * Math.PI * 52 * (1 - percentage / 100)}`}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dashoffset 1s ease' }}
            />
            <text x="60" y="55" textAnchor="middle" fill="white" fontSize="22" fontWeight="700">{percentage}%</text>
            <text x="60" y="73" textAnchor="middle" fill="#888" fontSize="11">{score}/{total}</text>
          </svg>
        </div>

        <div className="score-stats">
          <div className="stat-box correct-stat">
            <span className="stat-num">{score}</span>
            <span className="stat-lbl">Correct</span>
          </div>
          <div className="stat-box wrong-stat">
            <span className="stat-num">{total - score}</span>
            <span className="stat-lbl">Incorrect</span>
          </div>
          <div className="stat-box total-stat">
            <span className="stat-num">{total}</span>
            <span className="stat-lbl">Total</span>
          </div>
        </div>

        <p className="result-filename">Quiz: {uploadInfo?.filename}</p>
      </div>

      {/* Filter tabs */}
      <div className="filter-tabs">
        {['all', 'correct', 'wrong'].map(f => (
          <button
            key={f}
            className={`filter-tab ${filter === f ? 'active-tab' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? `All (${total})` : f === 'correct' ? `✓ Correct (${score})` : `✗ Wrong (${total - score})`}
          </button>
        ))}
      </div>

      {/* Results list */}
      <div className="results-list">
        {filtered.map((r) => (
          <div
            key={r.id}
            className={`result-item ${r.is_correct ? 'result-correct' : 'result-wrong'}`}
            onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
          >
            <div className="result-item-header">
              <span className={`result-badge ${r.is_correct ? 'badge-correct' : 'badge-wrong'}`}>
                {r.is_correct ? '✓' : '✗'}
              </span>
              <span className="result-q-num">Q{r.id}</span>
              <span className="result-q-text">{r.question}</span>
              <span className="expand-arrow">{expandedId === r.id ? '▲' : '▼'}</span>
            </div>

            {expandedId === r.id && (
              <div className="result-detail">
                {!r.is_correct && (
                  <div className="answer-row your-answer">
                    <span className="answer-label">Your answer:</span>
                    <span className="answer-val wrong-val">{r.selected_answer || 'Not answered'}</span>
                  </div>
                )}
                <div className="answer-row correct-answer">
                  <span className="answer-label">Correct answer:</span>
                  <span className="answer-val correct-val">{r.correct_answer}</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <button className="restart-btn" onClick={handleRestart}>
        ↩ Upload New PDF & Restart
      </button>
    </div>
  );
}
