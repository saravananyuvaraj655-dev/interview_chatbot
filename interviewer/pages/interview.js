import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import DifficultySelector from "../components/DifficultySelector";

const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Interview() {
  const router = useRouter();

  const [setup, setSetup] = useState(null);
  const [interviewId, setInterviewId] = useState(null);
  const [question, setQuestion] = useState("");
  const [difficulty, setDifficulty] = useState("normal");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [hint, setHint] = useState("");
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef(null);
  const answerBeforeListeningRef = useRef("");

  // Stop microphone when leaving the page
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  // ==========================
  // MICROPHONE / SPEECH INPUT
  // ==========================

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    setIsListening(false);
  };

  const startListening = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported. Please use Google Chrome."
      );
      return;
    }

    if (recognitionRef.current && isListening) {
      stopListening();
      return;
    }

    setError("");

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    answerBeforeListeningRef.current = answer.trim();

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let finalTranscript = "";
      let interimTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const text = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalTranscript += text + " ";
        } else {
          interimTranscript += text + " ";
        }
      }

      const base = answerBeforeListeningRef.current;

      const spokenText =
        `${finalTranscript}${interimTranscript}`.trim();

      setAnswer(
        [base, spokenText].filter(Boolean).join(" ")
      );
    };

    recognition.onerror = (event) => {
      setIsListening(false);

      if (
        event.error !== "no-speech" &&
        event.error !== "aborted"
      ) {
        setError(
          `Microphone error: ${event.error}. You can type your answer instead.`
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
    } catch (err) {
      setIsListening(false);
      recognitionRef.current = null;
      setError("Could not start microphone. Please try again.");
    }
  };

  // ==========================
  // START INTERVIEW
  // ==========================

  useEffect(() => {
    const savedSetup =
      localStorage.getItem("interviewSetup");

    if (!savedSetup) {
      router.push("/");
      return;
    }

    try {
      const parsedSetup = JSON.parse(savedSetup);

      setSetup(parsedSetup);

      setDifficulty(
        parsedSetup.difficulty || "normal"
      );

      startInterview(parsedSetup);

    } catch (err) {
      setError("Invalid interview setup.");
      setStarting(false);
    }
  }, []);

  const startInterview = async (config) => {
    try {
      setStarting(true);
      setError("");

      const response = await fetch(
        `${API}/api/interview/start`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(config),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to start interview"
        );
      }

      setInterviewId(data.interviewId);
      setQuestion(data.question);
      setDifficulty(data.difficulty);

      localStorage.setItem(
        "activeInterviewId",
        data.interviewId
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setStarting(false);
    }
  };

  // ==========================
  // CHANGE DIFFICULTY
  // ==========================

  const changeMode = async (newMode) => {
    if (
      !interviewId ||
      loading ||
      newMode === difficulty
    ) {
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API}/api/interview/${interviewId}/difficulty`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            difficulty: newMode,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to change mode"
        );
      }

      setDifficulty(newMode);

      setFeedback({
        reaction: `Difficulty changed to ${newMode.toUpperCase()}.`,
        score: null,
        evaluation: "",
        strengths: [],
        improvements: [],
      });

    } catch (err) {
      setError(err.message);
    }
  };

  // ==========================
  // SUBMIT ANSWER
  // ==========================

  const submitAnswer = async () => {
    if (!answer.trim() || loading) return;

    stopListening();

    try {
      setLoading(true);
      setError("");
      setHint("");

      const currentAnswer = answer.trim();
      const currentQuestion = question;

      const response = await fetch(
        `${API}/api/interview/${interviewId}/answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answer: currentAnswer,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Evaluation failed"
        );
      }

      setHistory((previous) => [
        ...previous,
        {
          question: currentQuestion,
          answer: currentAnswer,
          feedback: data,
        },
      ]);

      setFeedback(data);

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
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get hint"
        );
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
    stopListening();

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API}/api/interview/${interviewId}/end`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to end interview"
        );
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

  // ==========================
  // SHORT FEEDBACK TEXT
  // ==========================

  const compactText = (value, maxLength = 240) => {
    if (!value) return "";

    const text = String(value).trim();

    return text.length > maxLength
      ? `${text.slice(0, maxLength).trim()}…`
      : text;
  };

  // ==========================
  // LOADING SCREEN
  // ==========================

  if (starting) {
    return (
      <main className="loading-page">
        <div className="loading-spinner"></div>

        <h2>Preparing your interview...</h2>

        <p>AI is generating your first question.</p>
      </main>
    );
  }

  // ==========================
  // ERROR SCREEN
  // ==========================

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

  // ==========================
  // MAIN INTERVIEW UI
  // ==========================

  return (
    <main className="interview-page">

      {/* HEADER */}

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

        {/* SIDEBAR */}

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
              Change difficulty anytime. Your interview history remains unchanged.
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
              <span className="eyebrow">
                LIVE INTERVIEW
              </span>

              <h1>Interview Session</h1>

              <p>
                Answer naturally. Your interviewer adapts to your responses.
              </p>
            </div>

            <div className="question-counter">
              Question {questionNumber}
            </div>

          </div>

          {/* QUESTION */}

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
              onChange={(event) =>
                setAnswer(event.target.value)
              }
              placeholder="Type your answer or use the microphone to speak..."
              rows={6}
              disabled={loading}
            />

            <div className="answer-actions">

              {/* MICROPHONE BUTTON */}

              <button
                type="button"
                className="mic-button"
                onClick={
                  isListening
                    ? stopListening
                    : startListening
                }
                disabled={loading}
                aria-pressed={isListening}
              >
                {isListening
                  ? "⏹ Stop recording"
                  : "🎤 Speak answer"}
              </button>

              {isListening && (
                <span
                  className="listening-status"
                  role="status"
                >
                  🔴 Listening… speak clearly
                </span>
              )}

              {/* HINT BUTTON */}

              <button
                type="button"
                className="hint-button"
                onClick={requestHint}
                disabled={loading}
              >
                💡 Get hint
              </button>

              {/* SUBMIT BUTTON */}

              <button
                type="button"
                className="submit-answer-button"
                onClick={submitAnswer}
                disabled={loading || !answer.trim()}
              >
                {loading
                  ? "AI is evaluating..."
                  : "Submit Answer →"}
              </button>

            </div>

            <p className="mic-note">
              You can speak or type. Review the transcribed answer before submitting.
            </p>

          </div>

          {/* SHORT AI FEEDBACK */}

          {feedback && (
            <div className="feedback-panel">

              <div className="feedback-header">

                <div className="feedback-icon">
                  ✓
                </div>

                <div>
                  <h3>AI Feedback</h3>

                  <span>
                    {feedback.score !== null &&
                    feedback.score !== undefined
                      ? `Score: ${feedback.score}/100`
                      : "Mode updated"}
                  </span>
                </div>

              </div>

              {feedback.reaction && (
                <div className="feedback-reaction">
                  {compactText(feedback.reaction, 160)}
                </div>
              )}

              {feedback.evaluation && (
                <div className="evaluation-section">
                  <h4>Quick evaluation</h4>

                  <p>
                    {compactText(feedback.evaluation, 240)}
                  </p>
                </div>
              )}

              {feedback.strengths?.length > 0 && (
                <div className="evaluation-section">

                  <h4>✓ Strengths</h4>

                  <ul>
                    {feedback.strengths
                      .slice(0, 2)
                      .map((item, index) => (
                        <li key={index}>
                          {compactText(item, 140)}
                        </li>
                      ))}
                  </ul>

                </div>
              )}

              {feedback.improvements?.length > 0 && (
                <div className="evaluation-section">

                  <h4>↗ Improve next</h4>

                  <ul>
                    {feedback.improvements
                      .slice(0, 2)
                      .map((item, index) => (
                        <li key={index}>
                          {compactText(item, 140)}
                        </li>
                      ))}
                  </ul>

                </div>
              )}

            </div>
          )}

          {/* PREVIOUS ANSWERS */}

          {history.length > 0 && (
            <div className="history-panel">

              <h3>Previous answers</h3>

              {history.map((item, index) => (
                <details
                  key={index}
                  className="history-item"
                >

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

          {/* ERROR */}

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