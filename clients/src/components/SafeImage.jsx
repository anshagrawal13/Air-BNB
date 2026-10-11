import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";

// <img> that shows a neutral placeholder instead of a broken-image icon
// when the URL is missing or fails to load.
export default function SafeImage({ src, alt = "", className, ...rest }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className={`img-fallback${className ? ` ${className}` : ""}`} role="img" aria-label={alt || "Photo not available"}>
        <ImageOff size={28} aria-hidden="true" />
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} {...rest} />;
}
