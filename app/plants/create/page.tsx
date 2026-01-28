"use client";

import { useState } from "react";
import useFetch from "../../../services/useEffect";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface PlantType {
  id: number;
  name: string;
}

interface PlantTypesResponse {
  plant_types: PlantType[];
}

export default function CreatePlantPage() {
  const [name, setName] = useState("");
  const [getTimePlant, setGetTimePlant] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [spacing, setSpacing] = useState(0);
  const [typeId, setTypeId] = useState<string | number>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Charger les types de plantes depuis l'API
  const { data: plantTypesData } = useFetch(`${API_URL}/api/plant-types`);
  const plantTypesResponse = plantTypesData as PlantTypesResponse | null;
  const plantTypes = plantTypesResponse?.plant_types || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/plant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          name,
          getTimePlant,
          width,
          height,
          spacing,
          typeId: Number(typeId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message ||
          data.error ||
          "Erreur lors de la création de la plante";
        setError(errorMessage);
        return;
      }

      // La création d'une plante réussit, rediriger vers la liste des plantes
      router.push("/plants");
    } catch (err) {
      if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Erreur réseau: Impossible de contacter le serveur");
      } else if (err instanceof SyntaxError && err.message.includes("JSON")) {
        setError(
          "Erreur: Le serveur a retourné une réponse invalide. Vérifiez que l'API est correctement configurée."
        );
      } else {
        setError(
          err instanceof Error ? err.message : "Erreur de connexion inconnue"
        );
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] py-4 sm:py-8 px-4">
      <div className="w-full max-w-md rounded-lg bg-[var(--bg-gradient)] p-4 sm:p-6 md:p-8 shadow-lg">
        <h1 className="mb-4 sm:mb-6 text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)]">
          Création de plante
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Nom
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="getTimePlant"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Temps de récolte
            </label>
            <input
              id="getTimePlant"
              type="number"
              value={getTimePlant}
              onChange={(e) => setGetTimePlant(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="width"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Largeur
            </label>
            <input
              id="width"
              type="number"
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="height"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Hauteur
            </label>
            <input
              id="height"
              type="number"
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="spacing"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Espacement
            </label>
            <input
              id="spacing"
              type="number"
              value={spacing}
              onChange={(e) => setSpacing(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="typeId"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Type de plante
            </label>
            <select
              id="typeId"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              <option value="">Sélectionnez un type</option>
              {plantTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          {error && (
            <div className="rounded-md bg-[var(--alert)]/20 p-3 text-sm text-[var(--text-primary)] border border-[var(--alert)]">
              <strong>Erreur:</strong> {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Création..." : "Créer"}
          </button>
        </form>
      </div>
    </div>
  );
}
