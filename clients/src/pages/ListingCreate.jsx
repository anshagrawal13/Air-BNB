import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useFlash } from "../context/FlashContext.jsx";
import ListingForm from "../components/ListingForm.jsx";

export default function ListingCreate() {
  const navigate = useNavigate();
  const flash = useFlash();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formData) {
    setSubmitting(true);
    try {
      const data = await api.post("/listings", formData);
      flash.success(data.message);
      navigate(`/listings/${data.listing._id}`);
    } catch (err) {
      flash.error(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="container page">
      <div className="page-medium">
        <div className="page-header">
          <div>
            <h1>Add a new listing</h1>
            <p>Tell guests about your place. You can edit everything later.</p>
          </div>
        </div>
        <ListingForm submitLabel="Create listing" submitting={submitting} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
