import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import SafeImage from "./SafeImage.jsx";

const SWIPE_DISTANCE = 40; // pixels a finger must travel to count as a swipe

// Photo slideshow: previous/next buttons, dots, a "2 / 5" counter, arrow keys and swipe on phones.
// Works with any number of photos, including none and one (then no controls are shown).
export default function Gallery({ listing }) {
  const seen = new Set();
  const photos = [listing.image, ...(listing.gallery || [])].filter((p) => {
    if (!p || !p.url || seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });
  const count = photos.length;

  const [index, setIndex] = useState(0);
  const touchStart = useRef(null);

  // If the list of photos shrinks (for example after an edit), never point past the end.
  useEffect(() => {
    if (index > 0 && index >= count) setIndex(0);
  }, [count, index]);

  const go = (next) => count > 0 && setIndex((next + count) % count);

  function onKeyDown(e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
  }

  function onTouchStart(e) {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function onTouchEnd(e) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    // only horizontal swipes: a mostly vertical drag is the page scrolling
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? index + 1 : index - 1);
  }

  if (count === 0) {
    return (
      <div className="carousel">
        <SafeImage src={null} alt="No photos for this place" />
      </div>
    );
  }

  return (
    <div className="carousel" role="region" aria-roledescription="carousel" aria-label={`Photos of ${listing.title}`}>
      <div
        className="carousel-viewport"
        tabIndex={count > 1 ? 0 : undefined}
        onKeyDown={count > 1 ? onKeyDown : undefined}
        onTouchStart={count > 1 ? onTouchStart : undefined}
        onTouchEnd={count > 1 ? onTouchEnd : undefined}
      >
        <div className="carousel-track" style={{ transform: `translateX(-${index * 100}%)` }}>
          {photos.map((photo, i) => (
            <div className="carousel-slide" key={photo.url} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} aria-hidden={i !== index}>
              <SafeImage src={photo.url} alt={i === index ? `${listing.title}, photo ${i + 1} of ${count}` : ""} loading={i === 0 ? "eager" : "lazy"} draggable="false" />
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <button type="button" className="carousel-btn prev" aria-label="Previous photo" onClick={() => go(index - 1)}>
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="carousel-btn next" aria-label="Next photo" onClick={() => go(index + 1)}>
              <ChevronRight size={20} />
            </button>
            <span className="carousel-count" aria-live="polite">{index + 1} / {count}</span>
            <div className="carousel-dots">
              {photos.map((photo, i) => (
                <button key={photo.url} type="button" aria-label={`Show photo ${i + 1}`} aria-current={i === index} className={i === index ? "on" : ""} onClick={() => setIndex(i)} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
