import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { EmptyState } from "../components/States.jsx";

export default function NotFound() {
  return (
    <div className="container page">
      <EmptyState icon={SearchX} title="Page not found" action={<Link to="/" className="btn btn-primary">Back to home</Link>}>
        The page you're looking for doesn't exist.
      </EmptyState>
    </div>
  );
}
