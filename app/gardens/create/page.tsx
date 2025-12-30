"use client";

import { useState } from "react";
import useFetch from "../../../services/useEffect";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// interface PlantType {
//   id: number;
//   name: string;
// }

// interface PlantTypesResponse {
//   plant_types: PlantType[];
// }

export default function CreatePlantPage() {
  const [name, setName] = useState("");
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [status, setStatus] = useState(true);
  const [is_default, setIsDefault] = useState(false);
  const [userId, setUserId] = useState<string | number>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  //   // Charger les types de plantes depuis l'API
  //   const { data: plantTypesData } = useFetch(`${API_URL}/api/plant-types`);
  //   const plantTypesResponse = plantTypesData as PlantTypesResponse | null;
  //   const plantTypes = plantTypesResponse?.plant_types || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/garden`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          name,
          width,
          height,
          status,
          is_default,
          userId: Number(userId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de la création du jardin";
        setError(errorMessage);
        return;
      }

      // La création d'une plante réussit, rediriger vers la liste des plantes
      router.push("/gardens");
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
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg dark:bg-zinc-900">
        <h1 className="mb-6 text-2xl font-bold text-black dark:text-white">
          Création de jardin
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
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="status"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Statut
            </label>
            <select
              id="status"
              value={status ? "true" : "false"}
              onChange={(e) =>
                setStatus(e.target.value === "true" ? true : false)
              }
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              <option value="true">Actif</option>
              <option value="false">Inactif</option>
            </select>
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
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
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
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>
          <div>
            <label
              htmlFor="is_default"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Jardin par défaut
            </label>
            <select
              id="is_default"
              value={is_default ? "true" : "false"}
              onChange={(e) =>
                setIsDefault(e.target.value === "true" ? true : false)
              }
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              <option value="true">Oui</option>
              <option value="false">Non</option>
            </select>
          </div>
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900 dark:text-red-200">
              <strong>Erreur:</strong> {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Création..." : "Créer"}
          </button>
        </form>
      </div>
    </div>
  );
}
