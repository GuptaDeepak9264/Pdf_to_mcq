# 📄 PDF to MCQ Quiz Generator

Upload any PDF containing questions & answers → get an instant interactive multiple-choice quiz.

---

## 🚀 Quick Start (VS Code)

### Prerequisites
- **Python 3.9+** → https://www.python.org/downloads/
- **Node.js 18+** → https://nodejs.org/
- **VS Code** → https://code.visualstudio.com/

---

### Step 1 — Open the project in VS Code

```
File → Open Folder → select the extracted `pdf-mcq-quiz` folder
```

---

### Step 2 — Set up & run the Backend

Open a **new terminal** in VS Code (`Ctrl+`` ` ``):

```bash
# Navigate to backend
cd backend

# (Recommended) Create a virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
python main.py
```

✅ Backend is running at **http://localhost:8000**  
📖 API docs available at **http://localhost:8000/docs**

---

### Step 3 — Set up & run the Frontend

Open a **second terminal** in VS Code:

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start the React app
npm start
```

✅ Frontend opens at **http://localhost:3000**

---

## 🎯 How to Use

1. **Open** http://localhost:3000 in your browser
2. **Upload** a PDF file that contains questions and answers
3. Click **"Start Quiz"**
4. Answer all multiple-choice questions
5. Click **"Submit"** to see your score and detailed results

---

## 📋 Supported PDF Formats

The parser detects questions in these common formats:

| Format | Example |
|--------|---------|
| Numbered Q&A | `1. What is X?\nAnswer: Y` |
| Q:/A: style | `Q: What is X?\nA: Y` |
| Question marks | `What is photosynthesis?\nThe process of...` |

---

## 📁 Project Structure

```
pdf-mcq-quiz/
├── backend/
│   ├── main.py              # FastAPI app (all endpoints)
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── context/
│   │   │   └── QuizContext.js   # Global state
│   │   ├── pages/
│   │   │   ├── HomePage.js      # Upload UI
│   │   │   ├── QuizPage.js      # Quiz interface
│   │   │   └── ResultPage.js    # Score + review
│   │   ├── App.js               # Page routing
│   │   ├── App.css              # All styles
│   │   └── index.js             # Entry point
│   └── package.json
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/upload-pdf` | Upload & process PDF |
| GET | `/generate-quiz` | Fetch generated MCQs |
| POST | `/submit-answers` | Submit and score answers |
| GET | `/status` | Check processing status |
| DELETE | `/reset` | Clear current quiz |

---

## 🛠 Troubleshooting

**Port already in use?**
- Backend: edit `main.py` → change `port=8000` to `port=8001`
- Frontend: set `PORT=3001 npm start` or update proxy in `package.json`

**PDF not detected?**
- Ensure your PDF is text-based (not a scanned image)
- The PDF must contain questions with answers in a recognizable format

**`pip install` errors?**
- Upgrade pip: `python -m pip install --upgrade pip`
- On Linux: `sudo apt-get install python3-dev` may be needed for PyMuPDF

---

## 💡 Tips for Best Results

- Use PDFs where questions end with `?` or are numbered
- Answers should be on the line immediately after the question
- More questions in the PDF = more distractors available = better MCQ quality
