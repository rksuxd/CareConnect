// Light segment = pledged so far, gradient segment = physically received
export default function ProgressBar({ needed, pledged = 0, received = 0 }) {
  const percent = (value) => Math.min(100, needed ? (value / needed) * 100 : 0);

  return (
    <div
      className="relative h-2.5 w-full overflow-hidden rounded-full bg-stone-200/80"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={needed}
      aria-valuenow={Math.min(pledged, needed)}
    >
      <div
        className="absolute inset-y-0 left-0 rounded-full bg-brand-200 transition-[width] duration-500"
        style={{ width: `${percent(pledged)}%` }}
      />
      <div
        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500"
        style={{ width: `${percent(received)}%`, backgroundImage: "linear-gradient(90deg, #0d9488, #6366f1)" }}
      />
    </div>
  );
}