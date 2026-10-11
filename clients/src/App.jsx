import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Flash from "./components/Flash.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import ListingShow from "./pages/ListingShow.jsx";
import ListingCreate from "./pages/ListingCreate.jsx";
import ListingEdit from "./pages/ListingEdit.jsx";
import Checkout from "./pages/Checkout.jsx";
import BookingDetails from "./pages/BookingDetails.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import HostBookings from "./pages/HostBookings.jsx";
import MyListings from "./pages/MyListings.jsx";
import Profile from "./pages/Profile.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import NotFound from "./pages/NotFound.jsx";

// Scroll back to the top when the PAGE changes (the path), not when only the search/filters in
// the URL change. The effect returns nothing: returning window.scrollTo(...)'s result from an
// effect is what makes React complain about an invalid cleanup function.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Shortcut: <Private><SomePage /></Private>
const Private = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <Flash />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Navigate to="/" replace />} />
          <Route path="/listings/create" element={<Private><ListingCreate /></Private>} />
          <Route path="/listings/:id" element={<ListingShow />} />
          <Route path="/listings/:id/edit" element={<Private><ListingEdit /></Private>} />

          <Route path="/checkout/:id" element={<Private><Checkout /></Private>} />
          <Route path="/bookings" element={<Private><MyBookings /></Private>} />
          <Route path="/bookings/:id" element={<Private><BookingDetails /></Private>} />
          <Route path="/bookings/:id/confirmation" element={<Private><BookingDetails justBooked /></Private>} />
          <Route path="/host/bookings" element={<Private><HostBookings /></Private>} />
          <Route path="/my-listings" element={<Private><MyListings /></Private>} />
          <Route path="/profile" element={<Private><Profile /></Private>} />

          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
