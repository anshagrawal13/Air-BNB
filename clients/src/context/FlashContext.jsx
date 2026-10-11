import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

// Replaces connect-flash: one message at a time, shown at the top of the page.
const FlashContext = createContext(null);

export function FlashProvider({ children }) {
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  const clear = useCallback(() => setMessage(null), []);
  const success = useCallback((text) => setMessage({ type: "success", text }), []);
  const error = useCallback((text) => setMessage({ type: "error", text }), []);

  // auto-hide after a few seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  const value = useMemo(
    () => ({ message, success, error, clear }),
    [message, success, error, clear]
  );

  return <FlashContext.Provider value={value}>{children}</FlashContext.Provider>;
}

export function useFlash() {
  return useContext(FlashContext);
}
