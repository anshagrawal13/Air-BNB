import { useState } from "react";
import { Search } from "lucide-react";
import { useMeta, usePolicy } from "../hooks.js";
import { addDays } from "../utils.js";

// The big search box on the home page. Submitting calls onSearch({ q, checkIn, checkOut, guests }).
// Every field is optional, but check-in and check-out must be given together.
export default function SearchBar({ initial = {}, onSearch }) {
  const policy = usePolicy();
  const { states, popularPlaces } = useMeta();
  const [q, setQ] = useState(initial.q || "");
  const [checkIn, setCheckIn] = useState(initial.checkIn || "");
  const [checkOut, setCheckOut] = useState(initial.checkOut || "");
  const [guests, setGuests] = useState(initial.guests || "");
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    if (checkIn !== "" && checkOut === "") return setError("Please choose a check-out date too.");
    if (checkOut !== "" && checkIn === "") return setError("Please choose a check-in date too.");
    if (checkIn && checkOut && checkOut <= checkIn) return setError("Check-out must be after check-in.");
    setError("");
    onSearch({ q: q.trim(), checkIn, checkOut, guests });
  }

  function onCheckIn(value) {
    setCheckIn(value);
    if (checkOut && value && checkOut <= value) setCheckOut("");
  }

  return (
    <form onSubmit={submit} noValidate role="search" aria-label="Search places">
      <div className="search-bar">
        <div className="field">
          <label htmlFor="s-q">Where</label>
          <datalist id="place-suggestions">
            {[...new Set([...popularPlaces, ...states])].map((name) => <option key={name} value={name} />)}
          </datalist>
          <input id="s-q" className="input" placeholder="City, state or place" list="place-suggestions" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="s-in">Check-in</label>
          <input id="s-in" type="date" className="input" min={policy.today} value={checkIn} onChange={(e) => onCheckIn(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="s-out">Check-out</label>
          <input id="s-out" type="date" className="input" min={checkIn ? addDays(checkIn, 1) : policy.today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="s-guests">Guests</label>
          <select id="s-guests" className="select" value={guests} onChange={(e) => setGuests(e.target.value)}>
            <option value="">Any</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}+</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary"><Search size={18} /> Search</button>
      </div>
      {error && <div className="alert alert-danger" role="alert" style={{ marginTop: "0.75rem" }}>{error}</div>}
    </form>
  );
}
