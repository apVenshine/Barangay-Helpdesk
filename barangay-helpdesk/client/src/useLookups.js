import { useEffect, useState } from "react";
import { getResidents, getCategories, getStaff, getStatuses } from "./api.js";

// Loads the dropdown data once: residents, categories, staff and statuses.
export default function useLookups() {
  const [state, setState] = useState({
    loading: true,
    error: "",
    residents: [],
    categories: [],
    staff: [],
    statuses: [],
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getResidents(), getCategories(), getStaff(), getStatuses()])
      .then(([residents, categories, staff, statuses]) => {
        if (!cancelled) setState({ loading: false, error: "", residents, categories, staff, statuses });
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: err.message }));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
