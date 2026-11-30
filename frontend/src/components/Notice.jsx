const STYLES = {
  error: "border-brand-200 bg-brand-50 text-brand-800",
  success: "border-sky-500 bg-sky-100 text-sky-800",
  info: "border-sky-200 bg-sky-50 text-sky-800",
};

export default function Notice({ type = "info", children }) {
  if (!children) return null;
  return (
    <div role={type === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${STYLES[type]}`}>
      {children}
    </div>
  );
}