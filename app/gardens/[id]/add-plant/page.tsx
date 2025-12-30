"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../../../services/useEffect";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Plant {
  id: number;
  name: string;
  type_id: {
    id: number;
    name: string;
  } | null;
  get_time_plant: number;
  width: number;
  height: number;
  spacing: number;
}

interface PlantsResponse {
  plants: Plant[];
}

interface Garden {
  id: number;
  name: string;
  width: number;
  height: number;
}

interface GardenResponse {
  garden: Garden;
}

interface Status {
  id: number;
  name: string;
}

interface StatusesResponse {
  statuses: Status[];
}

export default function AddPlantToGardenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [gardenId, setGardenId] = useState<string>("");
  const [plantId, setPlantId] = useState<number>(0);
  const [statusId, setStatusId] = useState<number>(0);
  const [posX, setPosX] = useState<number>(0);
  const [posY, setPosY] = useState<number>(0);
  const [plantedOn, setPlantedOn] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Charger le jardin, les plantes et les statuts
  const { data: plantsData } = useFetch(`${API_URL}/api/plant`);
  const plantsResponse = plantsData as PlantsResponse | null;
  const plants = plantsResponse?.plants || [];

  const { data: statusesData } = useFetch(`${API_URL}/api/statuses`);
  const statusesResponse = statusesData as StatusesResponse | null;
  const statuses = statusesResponse?.statuses || [];

  useEffect(() => {
    const loadGardenId = async () => {
      const resolvedParams = await params;
      setGardenId(resolvedParams.id);
    };
    loadGardenId();
  }, [params]);

  const { data: gardenData } = useFetch(
    gardenId ? `${API_URL}/api/garden/${gardenId}` : null
  );
  const gardenResponse = gardenData as GardenResponse | null;
  const garden = gardenResponse?.garden;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!plantId || !gardenId || !statusId) {
      setError("Veuillez remplir tous les champs requis");
      setLoading(false);
      return;
    }

    // Trouver la plante sélectionnée pour calculer expected_harvest
    const selectedPlant = plants.find((p) => p.id === plantId);
    if (!selectedPlant) {
      setError("Plante introuvable");
      setLoading(false);
      return;
    }

    // Calculer expected_harvest : planted_on + get_time_plant (en jours)
    // const plantedDate = new Date(plantedOn);
    // const expectedHarvestDate = new Date(plantedDate);
    // expectedHarvestDate.setDate(
    //   expectedHarvestDate.getDate() + selectedPlant.get_time_plant
    // );
    // const expectedHarvest = expectedHarvestDate.toISOString().split("T")[0];

    try {
      const response = await fetch(`${API_URL}/api/garden/${gardenId}/plants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          plant_id: plantId,
          status_id: statusId,
          garden_id: Number(gardenId),
          pos_x: posX,
          pos_y: posY,
          planted_on: plantedOn,
          expected_harvest: plantedOn,
          notes: notes || "",
        }),
      });
      console.log(response);

      // Vérifier le Content-Type avant de parser le JSON
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        await response.text(); // Lire le texte pour éviter les warnings
        setError(
          `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText}. Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`
        );
        return;
      }

      const data = await response.json();
      console.log(data);

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de l'ajout de la plante";
        setError(errorMessage);
        return;
      }

      // Rediriger vers la page du jardin
      router.push(`/gardens/${gardenId}`);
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
          Ajouter une plante au jardin
        </h1>
        {garden && (
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            Jardin: <strong>{garden.name}</strong> ({garden.width}m ×{" "}
            {garden.height}m)
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="plant_id"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Plante
            </label>
            <select
              id="plant_id"
              value={plantId}
              onChange={(e) => setPlantId(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              <option value="">Sélectionner une plante</option>
              {plants.map((plant: Plant) => (
                <option key={plant.id} value={plant.id}>
                  {plant.name}
                  {plant.type_id && ` - ${plant.type_id.name}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="status_id"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Statut
            </label>
            <select
              id="status_id"
              value={statusId}
              onChange={(e) => setStatusId(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              <option value="">Sélectionner un statut</option>
              {statuses.map((status: Status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pos_x"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Position X (m)
            </label>
            <input
              id="pos_x"
              type="number"
              step="0.1"
              min="0"
              max={garden?.width || 100}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
            {garden && (
              <p className="mt-1 text-xs text-gray-500">Max: {garden.width}m</p>
            )}
          </div>

          <div>
            <label
              htmlFor="pos_y"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Position Y (m)
            </label>
            <input
              id="pos_y"
              type="number"
              step="0.1"
              min="0"
              max={garden?.height || 100}
              value={posY}
              onChange={(e) => setPosY(Number(e.target.value))}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
            {garden && (
              <p className="mt-1 text-xs text-gray-500">
                Max: {garden.height}m
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="planted_on"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Date de plantation
            </label>
            <input
              id="planted_on"
              type="date"
              value={plantedOn}
              onChange={(e) => setPlantedOn(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            />
          </div>

          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900 dark:text-red-200">
              <strong>Erreur:</strong> {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-zinc-800 dark:text-white dark:border-zinc-600 dark:hover:bg-zinc-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Ajout..." : "Ajouter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
