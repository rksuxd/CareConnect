// Light segment = pledged so far, dark segment = physically received
export default function ProgressBar({ needed, pledged = 0, received = 0 }) {
  const percent = (value) => Math.min(100, needed ? (value / needed) * 100 : 0);

  return (
    <div
      className="relative h-2.5 w-full overflow-hidden rounded-full bg-stone-200"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={needed}
      aria-valuenow={Math.min(pledged, needed)}
    >
      <div className="absolute inset-y-0 left-0 bg-brand-200" style={{ width: `${percent(pledged)}%` }} />
      <div className="absolute inset-y-0 left-0 bg-brand-700" style={{ width: `${percent(received)}%` }} />
    </div>
  );
}
