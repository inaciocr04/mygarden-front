import { useState, useEffect } from "react";

function useFetch(url: string) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState("Loading...");
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    fetch(url, {
      headers: headers,
    })
      .then((res) => {
        if (!res.ok) {
          if (res.status === 401) {
            throw new Error("Non authentifié. Veuillez vous connecter.");
          }
          throw new Error(`Erreur HTTP : ${res.status}`);
        }
        return res.json();
      })
      .then((data) => setData(data))
      .catch((err) => setError(err))
      .finally(() => setLoading("Loaded!"));
  }, [url]);

  return { data, loading, error };
}

export default useFetch;
