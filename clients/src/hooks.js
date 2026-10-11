import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

// useFetch("/listings/123") -> { data, error, loading, reload }
// Pass null as the path to skip loading (for example while waiting for something else).
export function useFetch(path) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .get(path)
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }));
    return () => {
      active = false;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

// The booking rules (currency, fees, cancellation window, server "today").
// Fetched once and shared by every component that needs it.
let policyPromise = null;
const FALLBACK_POLICY = {
  currency: "INR",
  serviceFeePercent: 10,
  freeCancellationDays: 2,
  paymentsEnabled: false,
  paymentNote: "No payment is collected in this app. A confirmed booking only reserves the dates.",
  today: new Date().toISOString().slice(0, 10),
};

export function usePolicy() {
  const [policy, setPolicy] = useState(FALLBACK_POLICY);
  useEffect(() => {
    let active = true;
    if (!policyPromise) {
      policyPromise = api.get("/bookings/policy").catch(() => {
        policyPromise = null; // try again next time
        return FALLBACK_POLICY;
      });
    }
    policyPromise.then((p) => active && setPolicy(p));
    return () => {
      active = false;
    };
  }, []);
  return policy;
}

// Lists the forms and filters need from the server: Indian states, property types, amenities,
// popular places. Fetched once and shared. { states, propertyTypes, amenities, popularPlaces, loading, error, reload }
let metaPromise = null;
export function useMeta() {
  const [state, setState] = useState({ data: null, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let active = true;
    if (!metaPromise) {
      metaPromise = api.get("/listings/meta").catch((error) => {
        metaPromise = null; // try again next time
        throw error;
      });
    }
    metaPromise.then(
      (data) => active && setState({ data, error: null }),
      (error) => active && setState({ data: null, error })
    );
    return () => {
      active = false;
    };
  }, [tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const data = state.data || {};
  return {
    states: data.states || [],
    propertyTypes: data.propertyTypes || [],
    amenities: data.amenities || [],
    popularPlaces: data.popularPlaces || [],
    loading: !state.data && !state.error,
    error: state.error,
    reload,
  };
}
