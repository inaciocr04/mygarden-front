"use client";

import { useState, useEffect, useRef } from "react";
import useFetch from "../../../services/useEffect";
import { useRouter } from "next/navigation";
import { useNotification } from "../../../contexts/NotificationContext";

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { showNotification } = useNotification();

  //   // Charger les types de plantes depuis l'API
  //   const { data: plantTypesData } = useFetch(`${API_URL}/api/plant-types`);
  //   const plantTypesResponse = plantTypesData as PlantTypesResponse | null;
  //   const plantTypes = plantTypesResponse?.plant_types || [];

  // Dessiner l'aperçu du jardin
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dimensions du canvas
    const canvasWidth = 400;
    const canvasHeight = 300;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Échelle : 1 mètre = 10 pixels (ajustable selon la taille du jardin)
    const maxDimension = Math.max(width, height, 1);
    const scale = Math.min(
      (canvasWidth - 40) / maxDimension,
      (canvasHeight - 40) / maxDimension,
      10
    );

    // Effacer le canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Dessiner le fond avec gradient
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (width > 0 && height > 0) {
      // Calculer la position centrée
      const gardenWidth = width * scale;
      const gardenHeight = height * scale;
      const x = (canvasWidth - gardenWidth) / 2;
      const y = (canvasHeight - gardenHeight) / 2;

      // Dessiner la grille
      const gridStep = 1; // 1 mètre
      const majorGridStep = 5; // 5 mètres

      // Lignes principales
      ctx.strokeStyle = "#86efac";
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= width; i += majorGridStep) {
        const gridX = x + i * scale;
        ctx.beginPath();
        ctx.moveTo(gridX, y);
        ctx.lineTo(gridX, y + gardenHeight);
        ctx.stroke();
      }
      for (let i = 0; i <= height; i += majorGridStep) {
        const gridY = y + i * scale;
        ctx.beginPath();
        ctx.moveTo(x, gridY);
        ctx.lineTo(x + gardenWidth, gridY);
        ctx.stroke();
      }

      // Lignes secondaires
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= width; i += gridStep) {
        if (i % majorGridStep !== 0) {
          const gridX = x + i * scale;
          ctx.beginPath();
          ctx.moveTo(gridX, y);
          ctx.lineTo(gridX, y + gardenHeight);
          ctx.stroke();
        }
      }
      for (let i = 0; i <= height; i += gridStep) {
        if (i % majorGridStep !== 0) {
          const gridY = y + i * scale;
          ctx.beginPath();
          ctx.moveTo(x, gridY);
          ctx.lineTo(x + gardenWidth, gridY);
          ctx.stroke();
        }
      }

      // Dessiner le rectangle du jardin avec ombre
      ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, gardenWidth, gardenHeight);
      ctx.shadowColor = "transparent";

      // Afficher les dimensions au centre
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.fillRect(canvasWidth / 2 - 60, canvasHeight / 2 - 15, 120, 30);
      ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(canvasWidth / 2 - 60, canvasHeight / 2 - 15, 120, 30);
      ctx.fillStyle = "#1f2937";
      ctx.font = "bold 14px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${width}m × ${height}m`, canvasWidth / 2, canvasHeight / 2);
    } else {
      // Message si aucune dimension
      ctx.fillStyle = "#9ca3af";
      ctx.font = "14px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "Entrez les dimensions pour voir l'aperçu",
        canvasWidth / 2,
        canvasHeight / 2
      );
    }
  }, [width, height]);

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
        showNotification("error", errorMessage);
        return;
      }

      // La création d'un jardin réussit, afficher une notification et rediriger
      showNotification("success", "Jardin créé avec succès !");
      router.push("/gardens");
    } catch (err) {
      let errorMsg = "";
      if (err instanceof TypeError && err.message.includes("fetch")) {
        errorMsg = "Erreur réseau: Impossible de contacter le serveur";
      } else if (err instanceof SyntaxError && err.message.includes("JSON")) {
        errorMsg =
          "Erreur: Le serveur a retourné une réponse invalide. Vérifiez que l'API est correctement configurée.";
      } else {
        errorMsg =
          err instanceof Error ? err.message : "Erreur de connexion inconnue";
      }
      setError(errorMsg);
      showNotification("error", errorMsg);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] py-8 px-4">
      <div className="w-full max-w-4xl rounded-lg bg-[var(--bg-gradient)] p-8 shadow-lg">
        <h1 className="mb-6 text-2xl font-bold text-[var(--text-primary)]">
          Création de jardin
        </h1>

        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Nom
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              />
            </div>
            <div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-[var(--text-secondary)]"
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
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              >
                <option value="true">Actif</option>
                <option value="false">Inactif</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="width"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Largeur
              </label>
              <input
                id="width"
                type="number"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              />
            </div>
            <div>
              <label
                htmlFor="height"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Hauteur
              </label>
              <input
                id="height"
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              />
            </div>
            <div>
              <label
                htmlFor="is_default"
                className="block text-sm font-medium text-[var(--text-secondary)]"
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
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              >
                <option value="true">Oui</option>
                <option value="false">Non</option>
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

          <div className="flex flex-col items-center justify-center">
            <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">
              Aperçu du jardin
            </h2>
            <div className="rounded-lg bg-[var(--bg-secondary)] p-4 shadow-md">
              <canvas
                ref={canvasRef}
                className="rounded border border-gray-200"
              />
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Échelle automatique selon les dimensions
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
