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
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  done ? "bg-brand-700 text-white" : "bg-stone-200 text-stone-500"
                }`}
              >
                {done ? <Check size={16} /> : index + 1}
              </span>
              <span className={`text-xs ${done ? "font-semibold text-brand-800" : "text-stone-500"}`}>{LABELS[step]}</span>
            </div>
            {index < STEPS.length - 1 && (
              <span className={`mx-2 mb-5 h-0.5 flex-1 ${index < current ? "bg-brand-700" : "bg-stone-200"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
