"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import useFetch from "../../../../services/useEffect";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface TreflePlant {
  id: number;
  common_name: string | null;
  slug: string;
  scientific_name: string;
  family: string;
  genus: string;
  image_url: string | null;
  year?: number | null;
  author?: string | null;
  status?: string;
  synonyms?: string[];
}

interface TrefleResponse {
  data: TreflePlant[];
  links: {
    self: string;
    first: string;
    next: string | null;
    last: string;
  };
  meta: {
    total: number;
  };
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
  const [treflePlantId, setTreflePlantId] = useState<number>(0);
  const [selectedPlant, setSelectedPlant] = useState<TreflePlant | null>(null);
  const [statusId, setStatusId] = useState<number>(0);
  const [posX, setPosX] = useState<number>(0);
  const [posY, setPosY] = useState<number>(0);
  const [plantedOn, setPlantedOn] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const router = useRouter();
  const positionCanvasRef = useRef<HTMLCanvasElement>(null);

  // Charger les plantes depuis l'API Trefle via le proxy
  const [trefleData, setTrefleData] = useState<TrefleResponse | null>(null);
  const [loadingPlants, setLoadingPlants] = useState(false);
  const [trefleError, setTrefleError] = useState<string | null>(null);

  useEffect(() => {
    // Debounce pour la recherche
    const timeoutId = setTimeout(
      () => {
        const loadTreflePlants = async () => {
          setLoadingPlants(true);
          setTrefleError(null);
          try {
            const params = new URLSearchParams();
            if (searchQuery) {
              params.append("q", searchQuery);
            } else {
              params.append("page", page.toString());
            }

            // Utiliser le proxy /api/trefle pour éviter les problèmes CORS
            const response = await fetch(`/api/trefle?${params.toString()}`);
            if (response.ok) {
              const data = await response.json();
              setTrefleData(data);
            } else {
              const errorData = await response.json().catch(() => ({}));
              setTrefleError(
                errorData.error ||
                  `Erreur ${response.status}: ${response.statusText}`
              );
            }
          } catch (err) {
            console.error("Erreur lors du chargement des plantes Trefle:", err);
            setTrefleError(
              err instanceof Error ? err.message : "Erreur de connexion"
            );
          } finally {
            setLoadingPlants(false);
          }
        };
        loadTreflePlants();
      },
      searchQuery ? 500 : 0
    ); // Debounce de 500ms pour la recherche

    return () => clearTimeout(timeoutId);
  }, [page, searchQuery]);

  const treflePlants = trefleData?.data || [];

  const {
    data: statusesData,
    loading: statusesLoading,
    error: statusesError,
  } = useFetch(`${API_URL}/api/statuses`);
  const statusesResponse = statusesData as StatusesResponse | null;
  const statuses = useMemo(
    () => statusesResponse?.statuses || [],
    [statusesResponse]
  );

  // Debug pour les statuts
  useEffect(() => {
    console.log("Statuts chargés:", statuses);
    console.log("Données brutes des statuts:", statusesData);
    console.log("Erreur statuts:", statusesError);
    console.log("Chargement statuts:", statusesLoading);
  }, [statuses, statusesData, statusesError, statusesLoading]);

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

  // Charger les plantes existantes pour vérifier les collisions
  const { data: existingPlantsData } = useFetch(
    gardenId ? `${API_URL}/api/garden/${gardenId}/plants` : null
  );
  const existingPlantsResponse = existingPlantsData as {
    garden_plants: Array<{
      id: number;
      pos_x: number;
      pos_y: number;
      plant_id: {
        width?: number;
        height?: number;
        spacing?: number;
      };
    }>;
  } | null;
  const existingPlants = existingPlantsResponse?.garden_plants || [];

  // Dessiner le canvas de positionnement
  useEffect(() => {
    const canvas = positionCanvasRef.current;
    if (!canvas || !garden) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = Math.min(
      600 / garden.width,
      400 / garden.height,
      20 // Max 20 pixels par mètre
    );
    canvas.width = garden.width * scale;
    canvas.height = garden.height * scale;

    // Effacer le canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dessiner le fond
    ctx.fillStyle = "#e8f5e9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Dessiner la grille
    ctx.strokeStyle = "#c8e6c9";
    ctx.lineWidth = 1;
    const gridStep = 1; // 1 mètre
    for (let i = 0; i <= garden.width; i += gridStep) {
      const x = i * scale;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let i = 0; i <= garden.height; i += gridStep) {
      const y = i * scale;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Dessiner les bordures
    ctx.strokeStyle = "#4caf50";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, canvas.width, canvas.height);

    // Dessiner la position actuelle si définie
    if (posX >= 0 && posY >= 0) {
      const x = posX * scale;
      const y = posY * scale;

      // Cercle pour la position
      ctx.fillStyle = "#1976d2";
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, 2 * Math.PI);
      ctx.fill();

      // Bordure du cercle
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Croix pour indiquer le point exact
      ctx.strokeStyle = "#1976d2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 12, y);
      ctx.lineTo(x + 12, y);
      ctx.moveTo(x, y - 12);
      ctx.lineTo(x, y + 12);
      ctx.stroke();
    }
  }, [garden, posX, posY]);

  // Fonction pour vérifier les collisions
  const checkCollision = (
    x: number,
    y: number,
    plantWidth: number,
    plantHeight: number,
    plantSpacing: number
  ): {
    valid: boolean;
    conflictingPlant: {
      id: number;
      pos_x: number;
      pos_y: number;
      plant_id: {
        width?: number;
        height?: number;
        spacing?: number;
      };
    } | null;
  } => {
    if (!garden) {
      return { valid: false, conflictingPlant: null };
    }

    // Calculer les limites de la nouvelle plante
    const totalWidth = plantWidth + plantSpacing * 2;
    const totalHeight = plantHeight + plantSpacing * 2;
    const bounds = {
      left: x - totalWidth / 2,
      right: x + totalWidth / 2,
      top: y - totalHeight / 2,
      bottom: y + totalHeight / 2,
    };

    // Vérifier les limites du jardin
    if (
      bounds.left < 0 ||
      bounds.right > garden.width ||
      bounds.top < 0 ||
      bounds.bottom > garden.height
    ) {
      return { valid: false, conflictingPlant: null };
    }

    // Vérifier les collisions avec les plantes existantes
    for (const existingPlant of existingPlants) {
      const existingWidth = existingPlant.plant_id.width || 1;
      const existingHeight = existingPlant.plant_id.height || 1;
      const existingSpacing = existingPlant.plant_id.spacing || 2;
      const existingTotalWidth = existingWidth + existingSpacing * 2;
      const existingTotalHeight = existingHeight + existingSpacing * 2;

      const existingBounds = {
        left: existingPlant.pos_x - existingTotalWidth / 2,
        right: existingPlant.pos_x + existingTotalWidth / 2,
        top: existingPlant.pos_y - existingTotalHeight / 2,
        bottom: existingPlant.pos_y + existingTotalHeight / 2,
      };

      // Vérifier si les rectangles se chevauchent
      if (
        !(
          bounds.right < existingBounds.left ||
          bounds.left > existingBounds.right ||
          bounds.bottom < existingBounds.top ||
          bounds.top > existingBounds.bottom
        )
      ) {
        return { valid: false, conflictingPlant: existingPlant };
      }
    }

    return { valid: true, conflictingPlant: null };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    console.log("=== DÉBUT SOUMISSION DU FORMULAIRE ===");
    console.log("Timestamp:", new Date().toISOString());

    if (!treflePlantId || !gardenId || !statusId) {
      const missingFields = [];
      if (!treflePlantId) missingFields.push("trefle_plant_id");
      if (!gardenId) missingFields.push("garden_id");
      if (!statusId) missingFields.push("status_id");
      console.error("✗ Champs manquants:", missingFields);
      setError(
        `Veuillez remplir tous les champs requis: ${missingFields.join(", ")}`
      );
      setLoading(false);
      return;
    }

    // Vérifier les collisions avant de soumettre
    // Les valeurs par défaut pour les plantes Trefle sont : width=1, height=1, spacing=2
    const plantWidth = 1; // Valeur par défaut du backend
    const plantHeight = 1;
    const plantSpacing = 2;

    const validation = checkCollision(
      posX,
      posY,
      plantWidth,
      plantHeight,
      plantSpacing
    );
    if (!validation.valid) {
      if (validation.conflictingPlant) {
        setError(
          `⚠️ Collision détectée ! Cette position entre en conflit avec une autre plante. Veuillez choisir une autre position.`
        );
      } else {
        setError(
          `⚠️ Position invalide ! La plante dépasse les limites du jardin (${garden?.width}m × ${garden?.height}m).`
        );
      }
      setLoading(false);
      return;
    }

    const requestData = {
      trefle_plant_id: treflePlantId,
      status_id: statusId,
      garden_id: Number(gardenId),
      pos_x: posX,
      pos_y: posY,
      planted_on: plantedOn,
      notes: notes || "",
    };

    console.log("✓ Validation OK");
    console.log("📤 Données envoyées au serveur:", requestData);
    console.log("📤 Plante sélectionnée complète:", selectedPlant);
    console.log("📤 URL:", `${API_URL}/api/garden/${gardenId}/plants`);

    try {
      console.log("⏳ Envoi de la requête...");
      const startTime = Date.now();

      const response = await fetch(`${API_URL}/api/garden/${gardenId}/plants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(requestData),
      });

      const endTime = Date.now();
      console.log(`⏱️ Temps de réponse: ${endTime - startTime}ms`);
      console.log("📥 Réponse reçue:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries()),
      });

      // Vérifier le Content-Type avant de parser le JSON
      const contentType = response.headers.get("content-type");
      console.log("📋 Content-Type:", contentType);

      if (!contentType || !contentType.includes("application/json")) {
        const textResponse = await response.text();
        console.error("✗ Réponse non-JSON reçue");
        console.error("  Status:", response.status, response.statusText);
        console.error("  Contenu:", textResponse.substring(0, 500));
        setError(
          `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText}. Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`
        );
        console.log("=== FIN SOUMISSION - ÉCHEC (non-JSON) ===");
        return;
      }

      console.log("📥 Parsing de la réponse JSON...");
      const data = await response.json();
      console.log("📥 Données JSON reçues:", data);

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de l'ajout de la plante";
        const errorDetails = data.details || "";
        console.error("✗✗✗ ERREUR SERVEUR ✗✗✗");
        console.error("  Status:", response.status, response.statusText);
        console.error("  Message:", errorMessage);
        console.error("  Détails:", errorDetails);
        console.error("  Données complètes:", data);
        setError(`${errorMessage}${errorDetails ? ` - ${errorDetails}` : ""}`);
        console.log("=== FIN SOUMISSION - ÉCHEC ===");
        return;
      }

      console.log("✓✓✓ SUCCÈS ✓✓✓");
      console.log("  Plante ajoutée au jardin avec succès");
      console.log("  Données retournées:", data);
      console.log("=== FIN SOUMISSION - SUCCÈS ===");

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
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black dark:text-white mb-2">
            Ajouter une plante au jardin
          </h1>
          {garden && (
            <p className="text-gray-600 dark:text-gray-400">
              Jardin: <strong>{garden.name}</strong> ({garden.width}m ×{" "}
              {garden.height}m)
            </p>
          )}
        </div>

        {/* Recherche */}
        <div className="mb-6 bg-white dark:bg-zinc-900 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
            Rechercher une plante
          </h2>
          <input
            type="text"
            placeholder="Rechercher une plante (nom commun ou scientifique)..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
          />
          {trefleData?.meta && (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {trefleData.meta.total.toLocaleString()} plante(s) trouvée(s)
            </p>
          )}
        </div>

        {/* Affichage des plantes en grille */}
        {loadingPlants && (
          <div className="text-center py-12">
            <div className="flex items-center justify-center gap-2 text-gray-600 dark:text-gray-400">
              <span className="animate-spin">⏳</span>
              <span>Chargement des plantes...</span>
            </div>
          </div>
        )}

        {trefleError && (
          <div className="rounded-md bg-red-50 p-4 text-sm text-red-800 dark:bg-red-900 dark:text-red-200 mb-6">
            <strong>Erreur:</strong> {trefleError}
          </div>
        )}

        {!loadingPlants && !trefleError && treflePlants.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">
              {searchQuery
                ? "Aucune plante trouvée pour cette recherche."
                : "Aucune plante disponible."}
            </p>
          </div>
        )}

        {!loadingPlants && treflePlants.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
            {treflePlants.map((plant: TreflePlant) => (
              <div
                key={plant.id}
                onClick={() => {
                  console.log("Plante sélectionnée:", plant);
                  console.log(
                    "Données complètes de la plante:",
                    JSON.stringify(plant, null, 2)
                  );
                  setTreflePlantId(plant.id);
                  setSelectedPlant(plant);
                }}
                className={`bg-white dark:bg-zinc-900 rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-all cursor-pointer border-2 ${
                  treflePlantId === plant.id
                    ? "border-blue-500 ring-2 ring-blue-300"
                    : "border-transparent hover:border-gray-300"
                }`}
              >
                {plant.image_url && (
                  <div className="relative h-48 w-full overflow-hidden">
                    <Image
                      src={plant.image_url}
                      alt={plant.common_name || plant.scientific_name}
                      fill
                      className="object-cover"
                      unoptimized
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </div>
                )}
                <div className="p-6">
                  <h3 className="text-xl font-bold text-black dark:text-white mb-2">
                    {plant.common_name || plant.scientific_name}
                  </h3>
                  {plant.common_name && plant.scientific_name && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 italic mb-3">
                      {plant.scientific_name}
                    </p>
                  )}
                  <div className="space-y-1 text-sm">
                    {plant.family && (
                      <div>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          Famille:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-400">
                          {plant.family}
                        </span>
                      </div>
                    )}
                    {plant.genus && (
                      <div>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          Genre:
                        </span>{" "}
                        <span className="text-gray-600 dark:text-gray-400">
                          {plant.genus}
                        </span>
                      </div>
                    )}
                  </div>
                  {treflePlantId === plant.id && (
                    <div className="mt-3 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-sm font-semibold">
                      ✓ Sélectionnée
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {trefleData && trefleData.links && (
          <div className="flex justify-center items-center gap-4 mb-8">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Première
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Précédent
            </button>
            <span className="text-gray-700 dark:text-gray-300">
              Page {page}
              {trefleData.meta &&
                ` sur ${Math.ceil(trefleData.meta.total / 20)}`}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!trefleData.links.next}
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Suivant
            </button>
          </div>
        )}

        {/* Formulaire pour les autres champs */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-zinc-900 rounded-lg shadow-md p-6 space-y-4"
        >
          {!treflePlantId && (
            <div className="rounded-md bg-yellow-50 p-3 text-sm text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              <strong>Attention:</strong> Veuillez sélectionner une plante
              ci-dessus en cliquant sur une carte.
            </div>
          )}

          {treflePlantId > 0 && selectedPlant && (
            <div className="rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-900 dark:text-green-200">
              <strong>✓ Plante sélectionnée:</strong>{" "}
              {selectedPlant.common_name || selectedPlant.scientific_name}
              <div className="mt-2 text-xs">
                <div>ID Trefle: {selectedPlant.id}</div>
                {selectedPlant.scientific_name && (
                  <div>Nom scientifique: {selectedPlant.scientific_name}</div>
                )}
                {selectedPlant.family && (
                  <div>Famille: {selectedPlant.family}</div>
                )}
                {selectedPlant.genus && <div>Genre: {selectedPlant.genus}</div>}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="status_id"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Statut
            </label>
            {statusesLoading === "Loading..." && (
              <p className="text-sm text-gray-500">Chargement des statuts...</p>
            )}
            {statusesError && (
              <div className="rounded-md bg-red-50 p-2 text-sm text-red-800 dark:bg-red-900 dark:text-red-200 mb-2">
                Erreur lors du chargement des statuts: {String(statusesError)}
              </div>
            )}
            <select
              id="status_id"
              value={statusId}
              onChange={(e) => setStatusId(Number(e.target.value))}
              required
              disabled={
                statusesLoading === "Loading..." || statuses.length === 0
              }
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">
                {statusesLoading === "Loading..."
                  ? "Chargement..."
                  : statuses.length === 0
                  ? "Aucun statut disponible"
                  : "Sélectionner un statut"}
              </option>
              {statuses.map((status: Status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </select>
            {statuses.length > 0 && (
              <p className="mt-1 text-xs text-gray-500">
                {statuses.length} statut(s) disponible(s)
              </p>
            )}
          </div>

          {/* Position sur le canvas */}
          {garden && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Position dans le jardin
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                Cliquez sur le jardin ci-dessous pour définir la position, ou
                saisissez les coordonnées manuellement
              </p>
              <div className="relative border border-gray-300 dark:border-zinc-600 rounded-lg overflow-hidden bg-white dark:bg-zinc-800">
                <canvas
                  ref={positionCanvasRef}
                  width={Math.min(600, garden.width * 20)}
                  height={Math.min(400, garden.height * 20)}
                  onClick={(e) => {
                    const canvas = positionCanvasRef.current;
                    if (!canvas || !garden) return;

                    const rect = canvas.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;

                    // Convertir les pixels en mètres
                    const scaleX = garden.width / canvas.width;
                    const scaleY = garden.height / canvas.height;
                    let newX = Math.max(0, Math.min(x * scaleX, garden.width));
                    let newY = Math.max(0, Math.min(y * scaleY, garden.height));

                    // Aligner le centre sur la grille (snap aux intersections)
                    const gridStep = 1; // 1 mètre
                    newX = Math.round(newX / gridStep) * gridStep;
                    newY = Math.round(newY / gridStep) * gridStep;

                    // S'assurer que les positions sont dans les limites
                    newX = Math.max(0, Math.min(newX, garden.width));
                    newY = Math.max(0, Math.min(newY, garden.height));

                    setPosX(newX);
                    setPosY(newY);
                  }}
                  className="w-full cursor-crosshair"
                  style={{ maxWidth: "100%", height: "auto" }}
                />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-4">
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
                    step="1"
                    min="0"
                    max={garden.width}
                    value={posX}
                    onChange={(e) =>
                      setPosX(Math.round(Number(e.target.value)))
                    }
                    required
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Max: {garden.width}m
                  </p>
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
                    step="1"
                    min="0"
                    max={garden.height}
                    value={posY}
                    onChange={(e) =>
                      setPosY(Math.round(Number(e.target.value)))
                    }
                    required
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Max: {garden.height}m
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Fallback si pas de jardin chargé */}
          {!garden && (
            <>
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
                  step="1"
                  min="0"
                  max={100}
                  value={posX}
                  onChange={(e) => setPosX(Math.round(Number(e.target.value)))}
                  required
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                />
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
                  step="1"
                  min="0"
                  max={100}
                  value={posY}
                  onChange={(e) => setPosY(Math.round(Number(e.target.value)))}
                  required
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                />
              </div>
            </>
          )}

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
