"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../services/useEffect";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Plants {
  id: number;
  name: string;
  type_id: {
    id: number;
    name: string;
  } | null;
  get_time_plant: number;
  created_at: string;
  updated_at: string;
  width: number;
  height: number;
  spacing: number;
}

interface PlantsResponse {
  plants: Plants[];
}

export default function PlantsPage() {
  const router = useRouter();
  const { data, loading, error } = useFetch(API_URL + "/api/plant");
  const plantsData = data as PlantsResponse | null;
  const plants = plantsData?.plants || [];

  useEffect(() => {
    if (error && String(error).includes("Non authentifié")) {
      router.push("/login");
    }
  }, [error, router]);

  return (
    <div className="App">
      <h1>Plants</h1>
      {loading === "Loading..." && <p>Chargement...</p>}
      {error && (
        <div>
          <p style={{ color: "red" }}>Erreur : {String(error)}</p>
          {String(error).includes("Non authentifié") && (
            <p>
              <a
                href="/login"
                style={{ color: "blue", textDecoration: "underline" }}
              >
                Se connecter
              </a>
            </p>
          )}
        </div>
      )}
      {plants.length === 0 && loading !== "Loading..." && !error && (
        <p>Aucune plante trouvée.</p>
      )}
      <ul>
        {plants.map((plant: Plants) => (
          <li key={plant.id}>
            <strong>{plant.name}</strong>
            {plant.type_id && ` - Type: ${plant.type_id.name}`}
            <br />
            <small>
              Dimensions: {plant.width} x {plant.height} cm | Espacement:{" "}
              {plant.spacing} cm | Temps de croissance: {plant.get_time_plant}{" "}
              jours
            </small>
            <a href={`/plants/${plant.id}`}>Voir les détails</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
