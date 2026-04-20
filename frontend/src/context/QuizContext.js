import React, { createContext, useContext, useState } from 'react';

const QuizContext = createContext(null);

export function QuizProvider({ children }) {
  const [uploadInfo, setUploadInfo] = useState(null);   // { filename, total_questions }
  const [questions, setQuestions] = useState([]);        // MCQ list
  const [answers, setAnswers] = useState([]);            // user's selected indices
  const [results, setResults] = useState(null);          // submission results

  const resetQuiz = () => {
    setUploadInfo(null);
    setQuestions([]);
    setAnswers([]);
    setResults(null);
  };

  return (
    <QuizContext.Provider value={{
      uploadInfo, setUploadInfo,
      questions, setQuestions,
      answers, setAnswers,
      results, setResults,
      resetQuiz
    }}>
      {children}
    </QuizContext.Provider>
  );
}

export function useQuiz() {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error('useQuiz must be used inside QuizProvider');
  return ctx;
}
