"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DifficultySelector from "../../components/DifficultySelector";

const API = process.env.NEXT_PUBLIC_API_URL;

export default function interview() {
  const router = useRouter();

  const [setup, setSetup] = useState(null);

  const [interviewId, setInterviewId] = useState(null);

  const [question, setQuestion] = useState("");

  const [answer, setAnswer] = useState("");

  const [difficulty, setDifficulty] = useState("normal");

  const [questionNumber, setQuestionNumber] = useState(1);

  const [loading, setLoading] = useState(false);

  const [starting, setStarting] = useState(true);

  const [feedback, setFeedback] = useState(null);

  const [hint, setHint] = useState("");

  const [history, setHistory] = useState([]);

  const [error, setError] = useState("");

  // ==========================
  // START INTERVIEW
  // ==========================

  useEffect(() => {
    const savedSetup = localStorage.getItem("interviewSetup");

    if (!savedSetup) {
      router.push("/");
      return;
    }

    const parsedSetup = JSON.parse(savedSetup);

    setSetup(parsedSetup);

    setDifficulty(parsedSetup.difficulty || "normal");

    startInterview(parsedSetup);
  }, []);

  const startInterview = async (config) => {
    try {
      setStarting(true);
      setError("");

      const response = await fetch(`${API}/api/interview/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(config)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to start interview");
      }

      setInterviewId(data.interviewId);
      setQuestion(data.question);
      setDifficulty(data.difficulty);

      localStorage.setItem("activeInterviewId", data.interviewId);

    } catch (err) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  };

  // ==========================
  // CHANGE MODE
  // ==========================

  const changeMode = async (newMode) => {
    if (!interviewId || loading || newMode === difficulty) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API}/api/interview/${interviewId}/difficulty`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            difficulty: newMode
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setDifficulty(newMode);

      setFeedback({
        reaction: `Difficulty changed to ${newMode.toUpperCase()}. Your next question and interviewer reactions will now follow this mode.`,
        score: null,
        evaluation: "",
        strengths: [],
        improvements: []
      });

    } catch (err) {
      setError(err.message);
    }
  };

  // ==========================
  // SUBMIT ANSWER
  // ==========================

  const submitAnswer = async () => {
    if (!answer.trim() || loading) {
      return;
    }

    try {
      setLoading(true);
      setError("");
      setHint("");

      const currentAnswer = answer;
      const currentQuestion = question;

      const response = await fetch(
        `${API}/api/interview/${interviewId}/answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            answer: currentAnswer
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Evaluation failed");
      }

      // Store current exchange locally for UI history
      setHistory((previous) => [
        ...previous,
        {
          question: currentQuestion,
          answer: currentAnswer,
          feedback: data
        }
      ]);

      // Show AI evaluation
      setFeedback(data);

      // Update next question
      setQuestion(data.nextQuestion);

      setQuestionNumber(data.questionNumber);

      setAnswer("");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================
  // REQUEST HINT
  // ==========================

  const requestHint = async () => {
    try {
      setError("");

      const response = await fetch(
        `${API}/api/interview/${interviewId}/hint`,
        {
          method: "POST"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setHint(data.hint);

    } catch (err) {
      setError(err.message);
    }
  };

  // ==========================
  // END INTERVIEW
  // ==========================

  const endInterview = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API}/api/interview/${interviewId}/end`,
        {
          method: "POST"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      localStorage.setItem(
        "finalInterviewReport",
        JSON.stringify(data.report)
      );

      localStorage.setItem(
        "completedInterviewId",
        interviewId
      );

      router.push("/results");

    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (starting) {
    return (
      <main className="loading-page">
        <div className="loading-spinner"></div>
        <h2>Preparing your interview...</h2>
        <p>AI is generating your first question.</p>
      </main>
    );
  }

  if (error && !interviewId) {
    return (
      <main className="loading-page">
        <h2>Unable to start interview</h2>
        <p className="error-text">{error}</p>
        <button
          className="primary-button"
          onClick={() => router.push("/")}
        >
          Back to setup
        </button>
      </main>
    );
  }

  return (
    <main className="interview-page">

      <header className="interview-header">

        <button
          className="brand-button"
          onClick={() => router.push("/")}
        >
          ✦ InterviewAI
        </button>

        <div className="interview-header-center">
          <span className="live-dot"></span>
          Interview in progress
        </div>

        <button
          className="end-button"
          onClick={endInterview}
          disabled={loading}
        >
          End Interview
        </button>

      </header>

      <div className="interview-layout">

        {/* LEFT PANEL */}

        <aside className="interview-sidebar">

          <div className="candidate-card">

            <div className="candidate-avatar">
              {(setup?.candidateName || "C")
                .charAt(0)
                .toUpperCase()}
            </div>

            <h3>
              {setup?.candidateName || "Candidate"}
            </h3>

            <p>{setup?.role}</p>

            <span className="type-tag">
              {setup?.interviewType} Interview
            </span>

          </div>

          <div className="sidebar-section">

            <h4>DIFFICULTY MODE</h4>

            <DifficultySelector
              difficulty={difficulty}
              onChange={changeMode}
              disabled={loading}
            />

            <p className="mode-explanation">
              Change difficulty anytime. Your interview history
              remains unchanged.
            </p>

          </div>

          <div className="sidebar-section">

            <h4>SESSION</h4>

            <div className="session-stat">
              <span>Questions answered</span>
              <strong>{history.length}</strong>
            </div>

            <div className="session-stat">
              <span>Current question</span>
              <strong>{questionNumber}</strong>
            </div>

            <div className="session-stat">
              <span>Selected mode</span>
              <strong className={`mode-text ${difficulty}`}>
                {difficulty.toUpperCase()}
              </strong>
            </div>

          </div>

        </aside>

        {/* MAIN INTERVIEW */}

        <section className="interview-main">

          <div className="interview-title">

            <div>
              <span className="eyebrow">LIVE INTERVIEW</span>

              <h1>Interview Session</h1>

              <p>
                Answer naturally. Your interviewer adapts to your responses.
              </p>
            </div>

            <div className="question-counter">
              Question {questionNumber}
            </div>

          </div>

          {/* CURRENT QUESTION */}

          <div className="question-panel">

            <div className="ai-heading">

              <div className="ai-avatar">
                ✦
              </div>

              <div>
                <strong>AI Interviewer</strong>

                <span>
                  {difficulty === "easy"
                    ? "Friendly mentor"
                    : difficulty === "normal"
                    ? "Professional interviewer"
                    : "Senior interviewer"}
                </span>
              </div>

            </div>

            <div className="question-content">

              <span className="question-label">
                QUESTION {questionNumber}
              </span>

              <h2>{question}</h2>

            </div>

          </div>

          {/* HINT */}

          {hint && (
            <div className="hint-panel">
              <strong>💡 AI Hint</strong>
              <p>{hint}</p>
            </div>
          )}

          {/* ANSWER AREA */}

          <div className="answer-panel">

            <label htmlFor="answer">
              Your answer
            </label>

            <textarea
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here. Explain your thinking..."
              rows={6}
              disabled={loading}
            />

            <div className="answer-actions">

              <button
                className="hint-button"
                onClick={requestHint}
                disabled={loading}
              >
                💡 Get hint
              </button>

              <button
                className="submit-answer-button"
                onClick={submitAnswer}
                disabled={loading || !answer.trim()}
              >
                {loading
                  ? "AI is evaluating..."
                  : "Submit Answer →"}
              </button>

            </div>

          </div>

          {/* FEEDBACK */}

          {feedback && (
            <div className="feedback-panel">

              <div className="feedback-header">
                <div className="feedback-icon">
                  ✓
                </div>

                <div>
                  <h3>AI Interviewer Feedback</h3>

                  <span>
                    {feedback.score !== null &&
                    feedback.score !== undefined
                      ? `Answer score: ${feedback.score}/100`
                      : "Mode updated"}
                  </span>
                </div>
              </div>

              <div className="feedback-reaction">
                {feedback.reaction}
              </div>

              {feedback.evaluation && (
                <div className="evaluation-section">
                  <h4>Evaluation</h4>
                  <p>{feedback.evaluation}</p>
                </div>
              )}

              {feedback.strengths?.length > 0 && (
                <div className="evaluation-section">
                  <h4>✓ Strengths</h4>

                  <ul>
                    {feedback.strengths.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {feedback.improvements?.length > 0 && (
                <div className="evaluation-section">
                  <h4>↗ Areas to improve</h4>

                  <ul>
                    {feedback.improvements.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

            </div>
          )}

          {/* HISTORY */}

          {history.length > 0 && (
            <div className="history-panel">

              <h3>Previous answers</h3>

              {history.map((item, index) => (
                <details key={index} className="history-item">

                  <summary>
                    Question {index + 1}
                    <span>
                      {item.feedback.score}/100
                    </span>
                  </summary>

                  <p className="history-question">
                    {item.question}
                  </p>

                  <p className="history-answer">
                    {item.answer}
                  </p>

                </details>
              ))}

            </div>
          )}

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

        </section>

      </div>

    </main>
  );
}