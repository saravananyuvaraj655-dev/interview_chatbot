"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function results() {
  const router = useRouter();

  const [report, setReport] = useState(null);
  const [interview, setInterview] = useState(null);

  useEffect(() => {
    const savedReport = localStorage.getItem(
      "finalInterviewReport"
    );

    const interviewId = localStorage.getItem(
      "completedInterviewId"
    );

    if (savedReport) {
      setReport(JSON.parse(savedReport));
    }

    if (interviewId) {
      fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/interview/${interviewId}`
      )
        .then((res) => res.json())
        .then((data) => setInterview(data))
        .catch(console.error);
    }
  }, []);

  if (!report) {
    return (
      <main className="loading-page">
        <h2>Loading your results...</h2>
      </main>
    );
  }

  const scores = [
    {
      title: "Technical Knowledge",
      score: report.technicalScore
    },
    {
      title: "Communication",
      score: report.communicationScore
    },
    {
      title: "Problem Solving",
      score: report.problemSolvingScore
    }
  ];

  return (
    <main className="results-page">

      <nav className="navbar results-navbar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          InterviewAI
        </div>

        <button
          className="secondary-button"
          onClick={() => router.push("/")}
        >
          New Interview
        </button>
      </nav>

      <section className="results-container">

        <div className="results-heading">
          <span className="eyebrow">INTERVIEW COMPLETED</span>

          <h1>Your Interview Report</h1>

          <p>
            Here's your personalized performance analysis.
          </p>
        </div>

        {/* OVERALL SCORE */}

        <div className="overall-score-card">

          <div className="score-circle">
            <div>
              <strong>{Math.round(report.overallScore)}</strong>
              <span>/100</span>
            </div>
          </div>

          <div className="overall-score-content">
            <h2>
              {report.overallScore >= 80
                ? "Excellent performance!"
                : report.overallScore >= 60
                ? "Good performance!"
                : report.overallScore >= 40
                ? "Keep improving!"
                : "Practice makes progress!"}
            </h2>

            <p>{report.summary}</p>

            <div className="result-tags">
              <span>
                {interview?.role || "Interview"}
              </span>

              <span>
                {interview?.interviewType || "Interview"}
              </span>
            </div>

          </div>

        </div>

        {/* CATEGORY SCORES */}

        <div className="score-grid">

          {scores.map((item, index) => (
            <div className="score-card" key={index}>

              <span>{item.title}</span>

              <strong>
                {Math.round(item.score)}
                <small>/100</small>
              </strong>

              <div className="score-bar">
                <div
                  className="score-bar-fill"
                  style={{
                    width: `${item.score}%`
                  }}
                />
              </div>

            </div>
          ))}

        </div>

        {/* STRENGTHS AND WEAKNESSES */}

        <div className="report-grid">

          <div className="report-card strengths-card">

            <h2>✓ Your strengths</h2>

            {report.strengths?.length ? (
              <ul>
                {report.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>No strengths were generated.</p>
            )}

          </div>

          <div className="report-card weaknesses-card">

            <h2>↗ Areas to improve</h2>

            {report.weaknesses?.length ? (
              <ul>
                {report.weaknesses.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p>No weaknesses were generated.</p>
            )}

          </div>

        </div>

        {/* RECOMMENDATIONS */}

        <div className="report-card recommendations-card">

          <h2>Personalized recommendations</h2>

          <div className="recommendation-list">
            {report.recommendations?.map((item, index) => (
              <div key={index} className="recommendation-item">
                <span>{index + 1}</span>
                <p>{item}</p>
              </div>
            ))}
          </div>

        </div>

        {/* QUESTION ANALYSIS */}

        {interview?.questions?.length > 0 && (
          <div className="report-card question-report">

            <h2>Question-wise performance</h2>

            {interview.questions.map((item, index) => (
              <div className="question-result" key={index}>

                <div className="question-result-header">
                  <strong>Question {index + 1}</strong>

                  <span className={`mode-badge ${item.difficulty}`}>
                    {item.difficulty}
                  </span>

                  <span className="question-score">
                    {item.score}/100
                  </span>
                </div>

                <p className="result-question">
                  {item.question}
                </p>

                <p className="result-answer">
                  <strong>Your answer:</strong> {item.answer}
                </p>

                <p className="result-evaluation">
                  {item.evaluation}
                </p>

              </div>
            ))}

          </div>
        )}

        {/* MODE HISTORY */}

        {interview?.modeHistory?.length > 0 && (
          <div className="report-card mode-history-card">

            <h2>Difficulty changes during interview</h2>

            <div className="mode-history-list">

              {interview.modeHistory.map((item, index) => (
                <div key={index} className="mode-history-item">

                  <span className={`mode-badge ${item.mode}`}>
                    {item.mode.toUpperCase()}
                  </span>

                  <span>
                    {new Date(item.changedAt).toLocaleString()}
                  </span>

                </div>
              ))}

            </div>

          </div>
        )}

        <div className="results-actions">

          <button
            className="primary-button"
            onClick={() => router.push("/")}
          >
            Practice again →
          </button>

          <button
            className="secondary-button"
            onClick={() => window.print()}
          >
            Download / Print report
          </button>

        </div>

      </section>

    </main>
  );
}