import { useState, useEffect } from "react";

function useFetch(url: string | null) {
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

    if (!url) {
      setLoading("Loaded!");
      return;
    }

    fetch(url, {
      headers: headers,
    })
      .then(async (res) => {
        // Vérifier le Content-Type avant de parser le JSON
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await res.text();
          throw new Error(
            `Erreur serveur: Le serveur a retourné une réponse non-JSON (${res.status} ${res.statusText}). Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`
          );
        }

        if (!res.ok) {
          if (res.status === 401) {
            throw new Error("Non authentifié. Veuillez vous connecter.");
          }
          // Essayer de parser le JSON pour obtenir le message d'erreur
          const errorData = await res.json().catch(() => ({}));
          throw new Error(
            errorData.error ||
              errorData.message ||
              `Erreur HTTP : ${res.status}`
          );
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
