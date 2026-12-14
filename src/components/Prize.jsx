import { Trophy } from "./Icons.jsx";

// Grand prize for the top demo of the night. Renders nothing when the night has no prize.
export function PrizeBanner({ prize, label = "Grand prize · top demo wins" }) {
  if (!prize) return null;
  return (
    <div className="prize">
      <span className="prize-icon">
        <Trophy size={20} />
      </span>
      <span className="prize-text">
        <span className="eyebrow mono">{label}</span>
        <strong>{prize}</strong>
      </span>
    </div>
  );
}

export function PrizeLine({ prize, label = "Grand prize:" }) {
  if (!prize) return null;
  return (
    <p className="prize-line">
      <Trophy size={14} />
      <span>
        {label} <strong>{prize}</strong>
      </span>
    </p>
  );
}
