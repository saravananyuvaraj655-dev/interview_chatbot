import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import OpenAI from "openai";

dotenv.config();

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000"
  })
);

// ===============================
// 1. MONGODB CONNECTION
// ===============================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Atlas connected successfully"))
  .catch((error) => console.error("MongoDB error:", error.message));

// ===============================
// 2. OPENAI CONFIGURATION
// ===============================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// ===============================
// 3. INTERVIEW SCHEMA
// ===============================

const interviewSchema = new mongoose.Schema(
  {
    candidateName: {
      type: String,
      default: "Candidate"
    },

    role: {
      type: String,
      required: true
    },

    interviewType: {
      type: String,
      default: "Technical"
    },

    difficulty: {
      type: String,
      enum: ["easy", "normal", "hard"],
      default: "normal"
    },

    duration: {
      type: Number,
      default: 10
    },

    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active"
    },

    currentQuestion: {
      type: String,
      default: ""
    },

    questionNumber: {
      type: Number,
      default: 1
    },

    questions: [
      {
        question: String,
        answer: String,
        difficulty: String,

        evaluation: String,
        reaction: String,

        score: Number,

        strengths: [String],
        improvements: [String],

        askedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    modeHistory: [
      {
        mode: String,
        changedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    finalReport: {
      overallScore: Number,
      technicalScore: Number,
      communicationScore: Number,
      problemSolvingScore: Number,

      strengths: [String],
      weaknesses: [String],
      recommendations: [String],

      summary: String
    }
  },
  {
    timestamps: true
  }
);

const Interview = mongoose.model("Interview", interviewSchema);

// ===============================
// 4. DIFFICULTY INSTRUCTIONS
// ===============================

const modeInstructions = {
  easy: `
You are a friendly, supportive interviewer and mentor.

INTERVIEW BEHAVIOR:
- Ask beginner-level questions.
- Use simple English.
- Focus on fundamentals.
- Be patient and encouraging.
- If an answer is incorrect, explain the concept gently.
- Provide hints when the candidate struggles.
- Ask simple follow-up questions.
- Avoid overwhelming the candidate.
- Give positive reinforcement when appropriate.
`,

  normal: `
You are a professional interviewer.

INTERVIEW BEHAVIOR:
- Ask realistic interview questions.
- Ask intermediate-level questions.
- Expect clear and structured explanations.
- Evaluate technical correctness.
- Ask practical follow-up questions.
- Do not give hints immediately.
- Maintain a neutral and professional tone.
- Ask about real-world use cases when appropriate.
`,

  hard: `
You are a challenging senior interviewer.

INTERVIEW BEHAVIOR:
- Ask advanced questions.
- Test deep technical understanding.
- Challenge incomplete answers.
- Ask about trade-offs.
- Ask about edge cases.
- Ask the candidate to justify decisions.
- Give minimal hints.
- Be critical but respectful.
- Do not insult or discourage the candidate.
`
};

// ===============================
// 5. AI JSON SCHEMA
// ===============================

const interviewResponseSchema = {
  type: "object",

  properties: {
    reaction: {
      type: "string"
    },

    score: {
      type: "number"
    },

    evaluation: {
      type: "string"
    },

    strengths: {
      type: "array",
      items: {
        type: "string"
      }
    },

    improvements: {
      type: "array",
      items: {
        type: "string"
      }
    },

    nextQuestion: {
      type: "string"
    },

    hint: {
      type: "string"
    }
  },

  required: [
    "reaction",
    "score",
    "evaluation",
    "strengths",
    "improvements",
    "nextQuestion",
    "hint"
  ],

  additionalProperties: false
};

// ===============================
// 6. AI INTERVIEW FUNCTION
// ===============================

async function askAI({
  role,
  interviewType,
  difficulty,
  history,
  currentQuestion,
  userAnswer,
  isFirstQuestion,
  isHintRequest
}) {
  const modePrompt = modeInstructions[difficulty];

  const conversation = history
    .map((item, index) => {
      return `
Question ${index + 1}: ${item.question}

Candidate Answer:
${item.answer}

Difficulty: ${item.difficulty}

Score: ${item.score}/100

Evaluation:
${item.evaluation}
`;
    })
    .join("\n\n");

  let task;

  if (isFirstQuestion) {
    task = `
Generate the first interview question.

Do not provide an evaluation.
The reaction should be an introduction to the interview.
Generate a question suitable for the selected role and difficulty.
`;
  } else if (isHintRequest) {
    task = `
The candidate requested a hint for this question:

${currentQuestion}

Give a hint appropriate for the selected difficulty.
Do not reveal the complete answer.
Do not generate the next question yet.
`;
  } else {
    task = `
Evaluate the candidate's answer.

CURRENT QUESTION:
${currentQuestion}

CANDIDATE ANSWER:
${userAnswer}

Evaluate:
- Correctness
- Relevance
- Depth
- Communication
- Practical understanding

Score the answer from 0 to 100.

Provide:
1. Natural interviewer reaction
2. Evaluation
3. Strengths
4. Improvements
5. Next interview question

The next question must use the CURRENT difficulty mode.
Adapt the next question based on the candidate's answer.
Do not repeat previous questions.
Ask only ONE next question.
`;
  }

  const prompt = `
You are InterviewAI, an intelligent interview simulation system.

JOB ROLE:
${role}

INTERVIEW TYPE:
${interviewType}

CURRENT DIFFICULTY:
${difficulty.toUpperCase()}

CURRENT MODE INSTRUCTIONS:
${modePrompt}

PREVIOUS INTERVIEW HISTORY:
${conversation || "No previous interview history."}

${task}

Important rules:
- Keep track of the conversation.
- Never repeat a previous question.
- Ask one question at a time.
- The difficulty is controlled by the candidate.
- Immediately respect the currently selected difficulty.
- Keep reactions natural.
- Scores must be between 0 and 100.
- Return JSON only.
`;

  const response = await openai.responses.create({
    model: MODEL,

    input: prompt,

    text: {
      format: {
        type: "json_schema",
        name: "interview_response",
        strict: true,
        schema: interviewResponseSchema
      }
    }
  });

  const output = response.output_text;

  if (!output) {
    throw new Error("AI returned an empty response");
  }

  return JSON.parse(output);
}

// ===============================
// 7. START INTERVIEW
// ===============================

app.post("/api/interview/start", async (req, res) => {
  try {
    const {
      candidateName,
      role,
      interviewType,
      difficulty,
      duration
    } = req.body;

    if (!role) {
      return res.status(400).json({
        message: "Job role is required"
      });
    }

    const selectedDifficulty = difficulty || "normal";

    if (!["easy", "normal", "hard"].includes(selectedDifficulty)) {
      return res.status(400).json({
        message: "Invalid difficulty"
      });
    }

    const aiResult = await askAI({
      role,
      interviewType: interviewType || "Technical",
      difficulty: selectedDifficulty,
      history: [],
      currentQuestion: "",
      userAnswer: "",
      isFirstQuestion: true,
      isHintRequest: false
    });

    const interview = await Interview.create({
      candidateName: candidateName || "Candidate",
      role,
      interviewType: interviewType || "Technical",
      difficulty: selectedDifficulty,
      duration: duration || 10,

      status: "active",

      currentQuestion: aiResult.nextQuestion,
      questionNumber: 1,

      questions: [],

      modeHistory: [
        {
          mode: selectedDifficulty,
          changedAt: new Date()
        }
      ]
    });

    res.status(201).json({
      success: true,
      interviewId: interview._id,
      question: aiResult.nextQuestion,
      difficulty: interview.difficulty,
      questionNumber: interview.questionNumber
    });

  } catch (error) {
    console.error("Start interview error:", error);

    res.status(500).json({
      message: "Failed to start interview",
      error: error.message
    });
  }
});

// ===============================
// 8. SUBMIT ANSWER
// ===============================

app.post("/api/interview/:id/answer", async (req, res) => {
  try {
    const { answer } = req.body;

    if (!answer || !answer.trim()) {
      return res.status(400).json({
        message: "Answer is required"
      });
    }

    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found"
      });
    }

    if (interview.status !== "active") {
      return res.status(400).json({
        message: "Interview has already ended"
      });
    }

    const currentQuestion = interview.currentQuestion;

    const aiResult = await askAI({
      role: interview.role,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      history: interview.questions,
      currentQuestion,
      userAnswer: answer,
      isFirstQuestion: false,
      isHintRequest: false
    });

    // Save the answer and evaluation
    interview.questions.push({
      question: currentQuestion,
      answer,
      difficulty: interview.difficulty,

      evaluation: aiResult.evaluation,
      reaction: aiResult.reaction,

      score: aiResult.score,

      strengths: aiResult.strengths,
      improvements: aiResult.improvements
    });

    // Store the next question
    interview.currentQuestion = aiResult.nextQuestion;
    interview.questionNumber++;

    await interview.save();

    res.json({
      success: true,

      reaction: aiResult.reaction,
      score: aiResult.score,
      evaluation: aiResult.evaluation,

      strengths: aiResult.strengths,
      improvements: aiResult.improvements,

      nextQuestion: aiResult.nextQuestion,

      difficulty: interview.difficulty,
      questionNumber: interview.questionNumber
    });

  } catch (error) {
    console.error("Answer error:", error);

    res.status(500).json({
      message: "Failed to evaluate answer",
      error: error.message
    });
  }
});

// ===============================
// 9. CHANGE DIFFICULTY
// ===============================

app.patch("/api/interview/:id/difficulty", async (req, res) => {
  try {
    const { difficulty } = req.body;

    if (!["easy", "normal", "hard"].includes(difficulty)) {
      return res.status(400).json({
        message: "Difficulty must be easy, normal, or hard"
      });
    }

    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found"
      });
    }

    if (interview.status !== "active") {
      return res.status(400).json({
        message: "Interview has already ended"
      });
    }

    const previousDifficulty = interview.difficulty;

    if (previousDifficulty !== difficulty) {
      interview.difficulty = difficulty;

      interview.modeHistory.push({
        mode: difficulty,
        changedAt: new Date()
      });

      await interview.save();
    }

    res.json({
      success: true,
      message: "Difficulty changed successfully",

      previousDifficulty,
      currentDifficulty: interview.difficulty,

      currentQuestion: interview.currentQuestion
    });

  } catch (error) {
    console.error("Difficulty change error:", error);

    res.status(500).json({
      message: "Failed to change difficulty",
      error: error.message
    });
  }
});

// ===============================
// 10. REQUEST HINT
// ===============================

app.post("/api/interview/:id/hint", async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found"
      });
    }

    if (interview.status !== "active") {
      return res.status(400).json({
        message: "Interview has already ended"
      });
    }

    const aiResult = await askAI({
      role: interview.role,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      history: interview.questions,
      currentQuestion: interview.currentQuestion,
      userAnswer: "",
      isFirstQuestion: false,
      isHintRequest: true
    });

    res.json({
      success: true,
      hint: aiResult.hint
    });

  } catch (error) {
    console.error("Hint error:", error);

    res.status(500).json({
      message: "Failed to generate hint"
    });
  }
});

// ===============================
// 11. END INTERVIEW / FINAL REPORT
// ===============================

app.post("/api/interview/:id/end", async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found"
      });
    }

    if (interview.status === "completed") {
      return res.json({
        success: true,
        report: interview.finalReport
      });
    }

    const averageScore =
      interview.questions.length > 0
        ? interview.questions.reduce(
            (sum, item) => sum + item.score,
            0
          ) / interview.questions.length
        : 0;

    const reportPrompt = `
You are an expert interview assessment system.

Analyze this interview and generate a professional final report.

Role:
${interview.role}

Interview Type:
${interview.interviewType}

Current difficulty:
${interview.difficulty}

Interview data:
${JSON.stringify(interview.questions, null, 2)}

Average question score:
${averageScore}

Return JSON with:
- overallScore
- technicalScore
- communicationScore
- problemSolvingScore
- strengths
- weaknesses
- recommendations
- summary

Scores must be between 0 and 100.
Do not invent performance details unsupported by the interview.
`;

    const reportResponse = await openai.responses.create({
      model: MODEL,

      input: reportPrompt,

      text: {
        format: {
          type: "json_schema",
          name: "interview_report",
          strict: true,

          schema: {
            type: "object",

            properties: {
              overallScore: {
                type: "number"
              },

              technicalScore: {
                type: "number"
              },

              communicationScore: {
                type: "number"
              },

              problemSolvingScore: {
                type: "number"
              },

              strengths: {
                type: "array",
                items: {
                  type: "string"
                }
              },

              weaknesses: {
                type: "array",
                items: {
                  type: "string"
                }
              },

              recommendations: {
                type: "array",
                items: {
                  type: "string"
                }
              },

              summary: {
                type: "string"
              }
            },

            required: [
              "overallScore",
              "technicalScore",
              "communicationScore",
              "problemSolvingScore",
              "strengths",
              "weaknesses",
              "recommendations",
              "summary"
            ],

            additionalProperties: false
          }
        }
      }
    });

    const report = JSON.parse(reportResponse.output_text);

    interview.status = "completed";
    interview.finalReport = report;

    await interview.save();

    res.json({
      success: true,
      report
    });

  } catch (error) {
    console.error("End interview error:", error);

    res.status(500).json({
      message: "Failed to generate report",
      error: error.message
    });
  }
});

// ===============================
// 12. GET INTERVIEW RESULT
// ===============================

app.get("/api/interview/:id", async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found"
      });
    }

    res.json(interview);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve interview"
    });
  }
});

// ===============================
// 13. GET INTERVIEW HISTORY
// ===============================

app.get("/api/interview/history", async (req, res) => {
  try {
    const interviews = await Interview.find()
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(interviews);

  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve interview history"
    });
  }
});

// ===============================
// 14. SERVER
// ===============================

app.get("/", (req, res) => {
  res.send("InterviewAI backend is running 🚀");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`InterviewAI server running on port ${PORT}`);
});