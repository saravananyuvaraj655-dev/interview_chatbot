"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const [candidateName, setCandidateName] = useState("");
  const [role, setRole] = useState("AI Engineer");
  const [interviewType, setInterviewType] = useState("Technical");
  const [difficulty, setDifficulty] = useState("normal");
  const [duration, setDuration] = useState(10);

  const [loading, setLoading] = useState(false);

  const startInterview = () => {
    const setup = {
      candidateName,
      role,
      interviewType,
      difficulty,
      duration
    };

    localStorage.setItem(
      "interviewSetup",
      JSON.stringify(setup)
    );

    router.push("/interview");
  };

  return (
    <main className="landing">

      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          InterviewAI
        </div>

        <a href="#features" className="nav-link">
          Features
        </a>
      </nav>

      <section className="hero">

        <div className="hero-content">

          <div className="eyebrow">
            ✦ AI POWERED INTERVIEW PRACTICE
          </div>

          <h1>
            Practice interviews.
            <br />
            <span>Become interview-ready.</span>
          </h1>

          <p>
            Experience realistic interviews with an intelligent AI
            interviewer that adapts to your skills, answers and
            difficulty level.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-button"
              onClick={() =>
                document
                  .getElementById("setup")
                  .scrollIntoView({ behavior: "smooth" })
              }
            >
              Start Mock Interview →
            </button>

            <a href="#features" className="secondary-button">
              Explore features
            </a>
          </div>

          <div className="hero-stats">
            <div>
              <strong>3</strong>
              <span>Difficulty modes</span>
            </div>

            <div>
              <strong>AI</strong>
              <span>Adaptive interviewer</span>
            </div>

            <div>
              <strong>∞</strong>
              <span>Practice sessions</span>
            </div>
          </div>

        </div>

        <div className="hero-visual">

          <div className="visual-glow"></div>

          <div className="mock-interview-card">

            <div className="mock-header">
              <div className="avatar">AI</div>

              <div>
                <strong>AI Interviewer</strong>
                <span>Interview in progress</span>
              </div>

              <div className="live-indicator">
                ● LIVE
              </div>
            </div>

            <div className="mock-question">
              <span>QUESTION 01</span>

              <h3>
                Explain the difference between machine learning
                and traditional programming.
              </h3>
            </div>

            <div className="mock-mode">
              <span>Current mode</span>
              <div className="mode-pill normal-pill">
                🟡 Normal
              </div>
            </div>

            <div className="mock-answer">
              <div className="answer-avatar">U</div>

              <p>
                Machine learning learns patterns from data,
                while traditional programming follows explicitly
                written rules.
              </p>
            </div>

            <div className="mock-feedback">
              <div className="feedback-icon">✓</div>

              <div>
                <strong>Good answer!</strong>

                <p>
                  You explained the fundamental difference clearly.
                  Let's explore a practical example.
                </p>
              </div>
            </div>

          </div>

        </div>

      </section>

      {/* SETUP SECTION */}

      <section className="setup-section" id="setup">

        <div className="section-heading">
          <span className="eyebrow">PERSONALIZED PRACTICE</span>

          <h2>Configure your interview</h2>

          <p>
            Customize the interview based on your career goal.
          </p>
        </div>

        <div className="setup-card">

          <div className="form-group">
            <label>Your name</label>

            <input
              type="text"
              placeholder="Enter your name"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Job role</label>

            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option>AI Engineer</option>
              <option>Data Scientist</option>
              <option>Machine Learning Engineer</option>
              <option>Full Stack Developer</option>
              <option>Frontend Developer</option>
              <option>Backend Developer</option>
              <option>Software Engineer</option>
              <option>Data Analyst</option>
              <option>DevOps Engineer</option>
              <option>Cybersecurity Engineer</option>
              <option>Custom Role</option>
            </select>
          </div>

          <div className="form-group">
            <label>Interview type</label>

            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
            >
              <option>Technical</option>
              <option>HR</option>
              <option>Behavioral</option>
              <option>Mixed</option>
            </select>
          </div>

          <div className="form-group">
            <label>Interview duration</label>

            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={20}>20 minutes</option>
            </select>
          </div>

          <div className="form-group full-width">

            <label>Choose difficulty</label>

            <div className="difficulty-options">

              <button
                type="button"
                className={`difficulty-card easy-card ${
                  difficulty === "easy" ? "selected" : ""
                }`}
                onClick={() => setDifficulty("easy")}
              >
                <span className="difficulty-emoji">🟢</span>

                <strong>Easy</strong>

                <span>Friendly & supportive</span>

                <small>Fundamental questions</small>
              </button>

              <button
                type="button"
                className={`difficulty-card normal-card ${
                  difficulty === "normal" ? "selected" : ""
                }`}
                onClick={() => setDifficulty("normal")}
              >
                <span className="difficulty-emoji">🟡</span>

                <strong>Normal</strong>

                <span>Professional interview</span>

                <small>Practical questions</small>
              </button>

              <button
                type="button"
                className={`difficulty-card hard-card ${
                  difficulty === "hard" ? "selected" : ""
                }`}
                onClick={() => setDifficulty("hard")}
              >
                <span className="difficulty-emoji">🔴</span>

                <strong>Hard</strong>

                <span>Challenging interviewer</span>

                <small>Advanced questions</small>
              </button>

            </div>

          </div>

          <button
            className="primary-button setup-start"
            onClick={startInterview}
            disabled={loading}
          >
            Start Interview →
          </button>

        </div>

      </section>

      {/* FEATURES */}

      <section className="features-section" id="features">

        <div className="section-heading">
          <span className="eyebrow">WHY INTERVIEWAI</span>

          <h2>More than a question bot</h2>

          <p>
            A personalized interview experience that adapts to you.
          </p>
        </div>

        <div className="feature-grid">

          <div className="feature-card">
            <div className="feature-icon">🧠</div>

            <h3>Adaptive AI Questions</h3>

            <p>
              Questions are generated dynamically based on your role,
              answers and current difficulty.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🎚️</div>

            <h3>Switch Difficulty Anytime</h3>

            <p>
              Change between Easy, Normal and Hard during your
              interview without restarting.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>

            <h3>AI Evaluation</h3>

            <p>
              Receive scores, strengths, weaknesses and personalized
              recommendations.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💬</div>

            <h3>Natural Reactions</h3>

            <p>
              The AI interviewer reacts differently according to your
              answer quality and difficulty mode.
            </p>
          </div>

        </div>

      </section>

      <footer className="footer">
        InterviewAI © 2026 — Practice. Improve. Succeed.
      </footer>

    </main>
  );
}