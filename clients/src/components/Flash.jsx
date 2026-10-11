import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { useFlash } from "../context/FlashContext.jsx";

// The success / error message that pops up at the top (the old "flash" messages).
export default function Flash() {
  const { message, clear } = useFlash();
  if (!message) return null;

  const isSuccess = message.type === "success";

  return (
    <div className={`toast ${isSuccess ? "toast-success" : "toast-error"}`} role={isSuccess ? "status" : "alert"}>
      {isSuccess ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
      <p>{message.text}</p>
      <button type="button" aria-label="Dismiss message" onClick={clear}>
        <X size={18} />
      </button>
    </div>
  );
}
