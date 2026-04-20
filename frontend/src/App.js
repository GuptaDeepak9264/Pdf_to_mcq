import React, { useState } from 'react';
import { QuizProvider } from './context/QuizContext';
import HomePage from './pages/HomePage';
import QuizPage from './pages/QuizPage';
import ResultPage from './pages/ResultPage';
import './App.css';

function App() {
  const [page, setPage] = useState('home'); // home | quiz | result

  return (
    <QuizProvider>
      <div className="app-shell">
        <nav className="top-nav">
          <div className="nav-brand" onClick={() => setPage('home')} style={{ cursor: 'pointer' }}>
            <span className="nav-logo">⬡</span>
            <span className="nav-title">QuizForge</span>
          </div>
          <div className="nav-steps">
            <span className={`nav-step ${page === 'home' ? 'step-active' : ''}`}>① Upload</span>
            <span className="step-sep">›</span>
            <span className={`nav-step ${page === 'quiz' ? 'step-active' : ''}`}>② Quiz</span>
            <span className="step-sep">›</span>
            <span className={`nav-step ${page === 'result' ? 'step-active' : ''}`}>③ Results</span>
          </div>
        </nav>

        <main className="main-content">
          {page === 'home' && <HomePage onStart={() => setPage('quiz')} />}
          {page === 'quiz' && <QuizPage onFinish={() => setPage('result')} />}
          {page === 'result' && <ResultPage onRestart={() => setPage('home')} />}
        </main>

        <footer className="app-footer">
          PDF MCQ Quiz Generator · Powered by FastAPI &amp; React
        </footer>
      </div>
    </QuizProvider>
  );
}

export default App;
