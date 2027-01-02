// Long words get smaller type, so a name is never cut in the middle of a word.
export default function EventName({ name }) {
  const longest = Math.max(...name.split(/\s+|(?<=-)/).map((word) => word.length), 1);
  const widest = (100 / (longest * 0.64)).toFixed(1);
  return (
    <div className="@container">
      <h1 style={{ fontSize: `clamp(1.5rem, ${widest}cqi, min(12.3cqi, 3.5rem, 10.5dvh))` }}>{name}</h1>
    </div>
  );
}
