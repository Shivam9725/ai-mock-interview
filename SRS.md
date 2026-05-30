# Software Requirements Specification (SRS)
## Project: Face-to-Face AI Mock Interview Prep App

This document outlines the complete functional and non-functional requirements of the premium, warm-light-themed AI Mock Interview Prep Application. It is designed to act as the single source of truth (SSoT) for manual testing, enabling a QA tester to derive **Test Scenarios**, **Test Cases**, and **Traceability Matrices**.

---

## 1. System Overview
The **AI Mock Interview Prep App** is a responsive, web-based React application designed to simulate a realistic technical interview. It verifies candidate setup via a live webcam/microphone stream, optionally reads resumes to customize questions, administers a structured 10-question voice/text interview, and evaluates performance using an advanced AI scoring engine with strict passing thresholds.

### Visual Design Guidelines (Theme)
* **Color Palette**: Curated, harmonious Warm-Light Peach and Sunset Orange HSL theme.
  * **Primary Accent**: Sunset Orange (`hsl(24, 100%, 50%)`)
  * **Secondary Accent**: Peach Cream (`hsl(28, 100%, 96%)`)
  * **Backgrounds**: Warm light cream/white gradients. No dark/black theme shades.
* **Layout**: Fluid card glassmorphism, rounded borders (`border-radius: 12px` or `16px`), elegant shadow depths, and subtle micro-animations (hover scaling, transition fades).

---

## 2. Feature-by-Feature Functional Requirements

### Feature 1: Hardware Setup & Verification (Webcam/Mic)
* **Description**: Before a candidate can enter the interview lobby, the application must verify and stream their camera feed to enforce an authentic "face-to-face" experience.
* **Requirements**:
  * **Req-1.1 (Access Request)**: The system must trigger a browser prompt requesting camera and microphone permissions (`navigator.mediaDevices.getUserMedia`).
  * **Req-1.2 (Webcam Feed)**: If permissions are granted, a real-time video stream must render inside a guided circular or oval overlay (facial alignment guide).
  * **Req-1.3 (State Locking)**: All interview initiation controls (lobby entrance) must be **locked/disabled** until the webcam is active and permission is verified.
  * **Req-1.4 (Error Handling)**: If permission is denied or no webcam is found, a clear, user-friendly warning card must display with instructions on how to enable browser permissions.
  * **Req-1.5 (Manual Bypass/Simulated Mode)**: For environments without cameras, a simulated placeholder video state must toggle clearly if a bypass flag is checked, but only as a fallback.

### Feature 2: Candidate Configuration & Resume Parser
* **Description**: The setup lobby allows candidates to select their interview track, difficulty level, and optionally upload a PDF resume for custom question adjustments.
* **Requirements**:
  * **Req-2.1 (Domain Tracks)**: Candidates must be able to select exactly one of the following 7 tracks:
    1. Java Development
    2. Python Development
    3. Frontend Development (React)
    4. Backend Development (Node.js)
    5. SQL & Database Engineering
    6. Software Testing (Manual)
    7. Software Testing (Automation)
  * **Req-2.2 (Difficulty Scales)**: Candidates must select one of the following 3 difficulty tiers:
    * **Junior / Beginner**: Basics, syntax, fundamental definitions (e.g., OOP pillars, basic syntax, error handling).
    * **Mid-Level**: Practical application, debugging, medium complexity logic, common design patterns, integration.
    * **Senior / Lead**: Architectural patterns, scale, caching, system design, performance bottlenecks, team leadership.
  * **Req-2.3 (Resume Upload)**: An upload zone must accept `.pdf` files.
  * **Req-2.4 (Resume Extraction)**: On upload, a client-side PDF parser (`pdfjs-dist` worker) must read and extract keywords, core skills, and past projects.
  * **Req-2.5 (Config Integration)**: Parsed keywords must be stored in the session context to inject personalized contexts into the interview questions.

### Feature 3: Interview Console & Question Shuffler
* **Description**: The core testing environment where the user interacts with the question set.
* **Requirements**:
  * **Req-3.1 (Interview Composition)**: Every session must contain exactly **10 questions** dynamically generated or selected based on track and level:
    * **7 Technical Questions** (relevant to the chosen track).
    * **2 Scenario/Situational Questions** (track-specific practical dilemmas).
    * **1 HR/Behavioral/Organizational Question** (workplace challenges, deadlines).
  * **Req-3.2 (TTS - Question Audio)**: When a question card is loaded, the system must read the question text out loud using browser Text-to-Speech (`SpeechSynthesis`). The user must have a button to mute/unmute or replay the audio.
  * **Req-3.3 (Answer Capture - Speech-to-Text)**: A candidate can record their response using a voice input button which triggers browser Voice Recognition (`SpeechRecognition`).
  * **Req-3.4 (Answer Capture - Manual Text)**: A rich, spacious text editor area must also be provided as a fallback/manual entry tool for candidates who prefer typing.
  * **Req-3.5 (Skipping/No Answer)**: Candidates can click a "Skip Question" button, which logs a blank/skipped response and advances the session.
  * **Req-3.6 (Progress Tracking)**: The console must display:
    * A progress bar showing the current question number (e.g., "Question 4 of 10").
    * A circular timer showing remaining time if a time limit is configured (optional).
  * **Req-3.7 (Submission Lock)**: Once the "Submit Answer" button is clicked, the current answer is locked and cannot be edited, and the system automatically loads the next question.

### Feature 4: AI Grading Engine & Evaluation Rules
* **Description**: The backend/local evaluator that scores candidates' answers using Gemini API integrations with a robust offline Demo Mode.
* **Requirements**:
  * **Req-4.1 (1-to-5 Point Scale)**: Each of the 10 questions must be evaluated and scored between `0` and `5` points based on the following rubric:
    * **5 (Excellent)**: Completely accurate, structured, covers core terminologies and gives great examples.
    * **4 (Very Good)**: Correct concepts, minor terminology detail or example missing.
    * **3 (Satisfactory)**: Good understanding but vague details or brief explanation.
    * **2 (Weak)**: Has a slight relation but includes incorrect terms or high confusion.
    * **1 (Very Poor)**: Extremely incorrect, completely off-track.
    * **0 (Skipped)**: Unattempted/Skipped.
  * **Req-4.2 (Passing Thresholds)**: The system computes the overall percentage out of 50 total possible points (10 questions × 5 max points) and classifies the score:
    | Class | Percentage Range | Points Range | Action/Label |
    | :--- | :--- | :--- | :--- |
    | **Passed** | `>= 75%` | `38 - 50` points | Visual green/peach card: "Passed - Ready for real interviews" |
    | **Needs Improvement** | `50% - 74%` | `25 - 37` points | Visual yellow/orange card: "Satisfactory - Needs more practice" |
    | **Domain Mismatch / Fails** | `< 50%` | `0 - 24` points | Visual warning red/orange card: "Strongly recommended to review foundational tracks" |

### Feature 5: Feedback & Analytics Dashboard
* **Description**: Renders a comprehensive performance report once the 10th question is submitted.
* **Requirements**:
  * **Req-5.1 (Visual Score Gauges)**: Display a large circular animated gauge representing the total score percentage.
  * **Req-5.2 (Threshold Alerts)**: Render one of the three threshold status cards (Passed / Needs Improvement / Fails) matching the rules in Req-4.2.
  * **Req-5.3 (Question-by-Question Breakdown)**: Display a detailed list of all 10 questions, including:
    * The candidate's submitted response.
    * The score awarded (1-5 scale) with an individual textual reasoning/critique.
    * An "Ideal/Sample Answer" for comparison.
  * **Req-5.4 (Topic Analysis & Weaknesses)**: Categorize weaknesses into specific technical topics (e.g., "OOP concepts" or "Exception handling") to help focus review efforts.
  * **Req-5.5 (Restart Action)**: Include a "Start New Interview" button that clears all active session states, wipes current results, and returns the user to the lobby setup screen.

---

## 3. Recommended Manual Test Scenarios & Cases
This section is curated for your manual tester to quickly start designing their test suite:

### Test Suite A: Hardware Setup Verification (Boundary & Error Cases)
1. **Scenario**: Verify hardware block state when permissions are rejected.
   * *Steps*: Launch page, prompt camera request ➔ click "Deny".
   * *Expected*: Screen displays "Camera Access Denied" card. The button to enter the interview lobby remains disabled.
2. **Scenario**: Verify successful video feed display.
   * *Steps*: Launch page, prompt camera request ➔ click "Allow".
   * *Expected*: Interview button becomes enabled, circular video viewport plays active camera stream.

### Test Suite B: Config Selection & Parsing
1. **Scenario**: Verify level-based question difficulty boundaries.
   * *Steps*: Select track "Java Development" + Level "Junior/Beginner" ➔ Start.
   * *Expected*: Generated questions strictly focus on basic definitions (OOP, methods, basic variables, loops). No advanced system design/architecture questions.
2. **Scenario**: Verify PDF resume keyword injection.
   * *Steps*: Upload a custom resume PDF containing rare terms like "Kubernetes" or "WebSockets" ➔ Start.
   * *Expected*: The generated scenario or technical questions should occasionally weave in questions referencing these terms.

### Test Suite C: Console Interaction
1. **Scenario**: Verify skipped question scoring logic.
   * *Steps*: On Question 3, click "Skip Question".
   * *Expected*: App advances to Question 4. The dashboard finally shows a score of `0/5` for Question 3.
2. **Scenario**: Verify voice transcription and manual text backup sync.
   * *Steps*: Click voice record, speak an answer, stop recording. Then edit the transcribed text manually.
   * *Expected*: Both voice and manual text sync flawlessly. The final submitted answer includes both spoken and typed segments.

### Test Suite D: Final Scoring Thresholds
1. **Scenario**: Verify exact boundary scoring categories.
   * *Boundary 1 (Fails/Mismatch)*: Total score = 24 points (48%). Expected card: "Strongly recommended to review foundational tracks".
   * *Boundary 2 (Needs Improvement)*: Total score = 25 points (50%) to 37 points (74%). Expected card: "Satisfactory - Needs more practice".
   * *Boundary 3 (Passed)*: Total score = 38 points (76%). Expected card: "Passed - Ready for real interviews".
