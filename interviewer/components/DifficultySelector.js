"use client";

export default function DifficultySelector({
  difficulty,
  onChange,
  disabled = false
}) {
  const modes = [
    {
      value: "easy",
      label: "Easy",
      emoji: "🟢",
      description: "Supportive"
    },
    {
      value: "normal",
      label: "Normal",
      emoji: "🟡",
      description: "Professional"
    },
    {
      value: "hard",
      label: "Hard",
      emoji: "🔴",
      description: "Challenging"
    }
  ];

  return (
    <div className="mode-selector">

      {modes.map((mode) => (
        <button
          key={mode.value}
          disabled={disabled}
          onClick={() => onChange(mode.value)}
          className={`mode-button ${mode.value} ${
            difficulty === mode.value ? "active" : ""
          }`}
        >
          <span>{mode.emoji}</span>

          <strong>{mode.label}</strong>

          <small>{mode.description}</small>
        </button>
      ))}

    </div>
  );
}