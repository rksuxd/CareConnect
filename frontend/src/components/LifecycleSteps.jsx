import { Check } from "lucide-react";
import StatusBadge from "./StatusBadge";

const STEPS = ["Pending", "Approved", "Received", "Distributed"];
const LABELS = {
  Pending: "Submitted",
  Approved: "Approved",
  Received: "Received",
  Distributed: "Distributed",
};

// Shows how far a pledge has travelled from submission to distribution
export default function LifecycleSteps({ status }) {
  if (status === "Declined" || status === "Cancelled") {
    return (
      <div className="flex items-center gap-2 text-sm text-stone-600">
        This pledge was <StatusBadge status={status} />
      </div>
    );
  }

  const current = STEPS.indexOf(status);
  return (
    <ol className="flex w-full items-center" aria-label="Pledge progress">
      {STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} className={`flex items-center ${index < STEPS.length - 1 ? "flex-1" : ""}`}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                  done ? "text-white shadow-md shadow-brand-700/30" : "bg-stone-200 text-stone-500"
                } ${index === current ? "ring-4 ring-brand-200" : ""}`}
                style={done ? { backgroundImage: "var(--gradient-brand)" } : undefined}
              >
                {done ? <Check size={17} /> : index + 1}
              </span>
              <span className={`text-xs ${done ? "font-semibold text-brand-800" : "text-stone-500"}`}>{LABELS[step]}</span>
            </div>
            {index < STEPS.length - 1 && (
              <span
                className={`mx-2 mb-6 h-1 flex-1 rounded-full ${index < current ? "" : "bg-stone-200"}`}
                style={index < current ? { backgroundImage: "linear-gradient(90deg, #e10600, #b80500)" } : undefined}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}