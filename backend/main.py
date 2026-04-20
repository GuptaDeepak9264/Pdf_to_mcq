from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import tempfile
import os
import re
import random
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

app = FastAPI(title="PDF MCQ Quiz Generator", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage
quiz_store: Dict[str, Any] = {
    "mcqs": [],
    "raw_qa_pairs": [],
    "status": "idle",
    "filename": ""
}


class AnswerSubmission(BaseModel):
    answers: List[Optional[int]]  # index of selected option for each question


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF using pdfplumber with PyMuPDF fallback."""
    text = ""
    try:
        import pdfplumber
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        if text.strip():
            return text
    except Exception as e:
        print(f"pdfplumber failed: {e}")

    try:
        import fitz  # PyMuPDF
        doc = fitz.open(file_path)
        for page in doc:
            text += page.get_text() + "\n"
        doc.close()
        if text.strip():
            return text
    except Exception as e:
        print(f"PyMuPDF failed: {e}")

    raise HTTPException(status_code=422, detail="Could not extract text from PDF. Ensure it's a text-based PDF.")


def parse_qa_pairs(text: str) -> List[Dict[str, str]]:
    """Parse question-answer pairs from extracted PDF text using multiple strategies."""
    qa_pairs = []

    # Strategy 1: Numbered Q&A format like "1. Question\nAnswer: ..."
    pattern1 = re.compile(
        r'(?:^|\n)\s*(\d+[\.\)]\s*.+?)\s*\n\s*(?:Answer|Ans|A)[\s:\.]+(.+?)(?=\n\s*\d+[\.\)]|\Z)',
        re.IGNORECASE | re.DOTALL
    )
    matches = pattern1.findall(text)
    if matches:
        for q, a in matches:
            q = q.strip()
            a = a.strip().split('\n')[0].strip()
            if len(q) > 10 and len(a) > 1:
                qa_pairs.append({"question": q, "answer": a})

    # Strategy 2: Q: / A: format
    if len(qa_pairs) < 3:
        pattern2 = re.compile(
            r'Q\s*[:\.]\s*(.+?)\s*\n\s*A\s*[:\.]\s*(.+?)(?=Q\s*[:\.]|\Z)',
            re.IGNORECASE | re.DOTALL
        )
        matches2 = pattern2.findall(text)
        for q, a in matches2:
            q = q.strip()
            a = a.strip().split('\n')[0].strip()
            if len(q) > 10 and len(a) > 1:
                qa_pairs.append({"question": q, "answer": a})

    # Strategy 3: Question ends with "?" followed by answer on next line(s)
    if len(qa_pairs) < 3:
        pattern3 = re.compile(
            r'(\d+[\.\)]?\s*[A-Z][^?]+\?)\s*\n\s*([^\n]+)',
            re.MULTILINE
        )
        matches3 = pattern3.findall(text)
        for q, a in matches3:
            q = q.strip()
            a = a.strip()
            if len(q) > 10 and len(a) > 1 and not a[0].isdigit():
                qa_pairs.append({"question": q, "answer": a})

    # Strategy 4: Lines with question marks as questions, next non-empty line as answer
    if len(qa_pairs) < 3:
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        i = 0
        while i < len(lines) - 1:
            line = lines[i]
            if line.endswith('?') and len(line) > 15:
                next_line = lines[i + 1]
                if len(next_line) > 1 and not next_line.endswith('?'):
                    qa_pairs.append({"question": line, "answer": next_line})
                    i += 2
                    continue
            i += 1

    # Deduplicate
    seen = set()
    unique_pairs = []
    for pair in qa_pairs:
        key = pair["question"][:60].lower()
        if key not in seen:
            seen.add(key)
            unique_pairs.append(pair)

    return unique_pairs


def clean_option(text: str) -> str:
    """Clean and truncate option text."""
    text = re.sub(r'^[A-Da-d][\.\)]\s*', '', text)
    text = text.strip()
    if len(text) > 120:
        text = text[:120].rsplit(' ', 1)[0] + '...'
    return text


def generate_distractors(correct_answer: str, all_answers: List[str], num_distractors: int = 3) -> List[str]:
    """Generate plausible incorrect options using other answers + variations."""
    distractors = []
    correct_lower = correct_answer.lower().strip()

    # Pool from other answers
    other_answers = [a for a in all_answers if a.lower().strip() != correct_lower and len(a) > 1]
    random.shuffle(other_answers)

    for ans in other_answers:
        cleaned = clean_option(ans)
        if cleaned.lower() != correct_lower and cleaned not in distractors:
            distractors.append(cleaned)
        if len(distractors) >= num_distractors:
            break

    # Fill remaining with synthetic variations
    fillers = [
        "None of the above",
        "All of the above",
        "Cannot be determined",
        "Not mentioned in the text",
        "Both A and B",
        "The information is insufficient",
        "It depends on the context",
        "This is not applicable"
    ]

    random.shuffle(fillers)
    for filler in fillers:
        if filler not in distractors and filler.lower() != correct_lower:
            distractors.append(filler)
        if len(distractors) >= num_distractors:
            break

    return distractors[:num_distractors]


def build_mcqs(qa_pairs: List[Dict[str, str]]) -> List[Dict[str, Any]]:
    """Convert Q&A pairs into MCQ format."""
    all_answers = [pair["answer"] for pair in qa_pairs]
    mcqs = []

    for i, pair in enumerate(qa_pairs):
        question = pair["question"]
        correct = clean_option(pair["answer"])
        distractors = generate_distractors(correct, all_answers)

        options = [correct] + distractors
        random.shuffle(options)
        correct_index = options.index(correct)

        mcqs.append({
            "id": i + 1,
            "question": question,
            "options": options,
            "correct_index": correct_index
        })

    return mcqs


@app.get("/")
def root():
    return {"message": "PDF MCQ Quiz Generator API", "status": "running"}


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    """Upload and process a PDF file."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    quiz_store["status"] = "processing"
    quiz_store["mcqs"] = []
    quiz_store["raw_qa_pairs"] = []

    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        content = await file.read()
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        tmp.write(content)
        tmp_path = tmp.name

    try:
        text = extract_text_from_pdf(tmp_path)
        if not text or len(text.strip()) < 50:
            raise HTTPException(status_code=422, detail="PDF contains too little readable text.")

        qa_pairs = parse_qa_pairs(text)
        if len(qa_pairs) < 1:
            raise HTTPException(
                status_code=422,
                detail="No question-answer pairs detected. Ensure the PDF contains questions with answers."
            )

        mcqs = build_mcqs(qa_pairs)
        quiz_store["mcqs"] = mcqs
        quiz_store["raw_qa_pairs"] = qa_pairs
        quiz_store["status"] = "ready"
        quiz_store["filename"] = file.filename

        return {
            "message": "PDF processed successfully",
            "filename": file.filename,
            "total_questions": len(mcqs),
            "status": "ready"
        }
    except HTTPException:
        quiz_store["status"] = "error"
        raise
    except Exception as e:
        quiz_store["status"] = "error"
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")
    finally:
        os.unlink(tmp_path)


@app.get("/generate-quiz")
def generate_quiz():
    """Return the list of generated MCQs (without correct answers)."""
    if quiz_store["status"] != "ready":
        raise HTTPException(status_code=400, detail="No quiz ready. Please upload a PDF first.")

    # Return without correct_index to prevent cheating from frontend
    safe_mcqs = [
        {
            "id": mcq["id"],
            "question": mcq["question"],
            "options": mcq["options"]
        }
        for mcq in quiz_store["mcqs"]
    ]
    return {
        "total": len(safe_mcqs),
        "questions": safe_mcqs,
        "filename": quiz_store["filename"]
    }


@app.post("/submit-answers")
def submit_answers(submission: AnswerSubmission):
    """Score submitted answers."""
    if quiz_store["status"] != "ready":
        raise HTTPException(status_code=400, detail="No quiz available.")

    mcqs = quiz_store["mcqs"]
    answers = submission.answers

    if len(answers) != len(mcqs):
        raise HTTPException(
            status_code=400,
            detail=f"Expected {len(mcqs)} answers, got {len(answers)}."
        )

    results = []
    score = 0

    for i, mcq in enumerate(mcqs):
        selected = answers[i]
        correct_idx = mcq["correct_index"]
        is_correct = selected == correct_idx

        if is_correct:
            score += 1

        results.append({
            "id": mcq["id"],
            "question": mcq["question"],
            "selected_index": selected,
            "correct_index": correct_idx,
            "selected_answer": mcq["options"][selected] if selected is not None else "Not answered",
            "correct_answer": mcq["options"][correct_idx],
            "is_correct": is_correct
        })

    return {
        "score": score,
        "total": len(mcqs),
        "percentage": round((score / len(mcqs)) * 100, 1),
        "results": results
    }


@app.get("/status")
def get_status():
    return {
        "status": quiz_store["status"],
        "total_questions": len(quiz_store["mcqs"]),
        "filename": quiz_store["filename"]
    }


@app.delete("/reset")
def reset_quiz():
    quiz_store.update({"mcqs": [], "raw_qa_pairs": [], "status": "idle", "filename": ""})
    return {"message": "Quiz reset successfully"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
