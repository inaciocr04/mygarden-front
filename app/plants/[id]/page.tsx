"use client";

import { use } from "react";
import useFetch from "../../../services/useEffect";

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
  plant: Plants;
}

export default function PlantsIdPage({
  params,
}: {
  params: Promise<{ id: number }>;
}) {
  const { id } = use(params);
  const { data, loading, error } = useFetch(API_URL + "/api/plant/" + id);
  const plantData = data as PlantsResponse | null;
  const plant = plantData?.plant || null;

  return (
    <div className="App">
      <h1>Détails de la plante {plant?.name}</h1>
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
      {plant === null && loading !== "Loading..." && !error && (
        <p>Aucune plante trouvée.</p>
      )}
      <ul>
        <li key={plant?.id}>
          <strong>{plant?.name}</strong>
          {plant?.type_id && ` - Type: ${plant?.type_id.name}`}
          <br />
          <small>
            Dimensions: {plant?.width} x {plant?.height} cm | Espacement:{" "}
            {plant?.spacing} cm | Temps de croissance: {plant?.get_time_plant}{" "}
            jours
          </small>
          <a href="/plants">Retour à la liste des plantes</a>
        </li>
      </ul>
    </div>
  );
}
