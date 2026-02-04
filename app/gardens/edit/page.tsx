"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import useFetch from "../../../services/useEffect";
import { useNotification } from "../../../contexts/NotificationContext";
import { Button, Card, Alert } from "../../../components/ui";
import LoadingPlant from "../../../components/LoadingPlant";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Garden {
  id: number;
  name: string;
  width: number;
  height: number;
  status: boolean;
  is_default: boolean;
}

interface GardenResponse {
  garden: Garden;
}

export default function EditGardenPage() {
  const searchParams = useSearchParams();
  const gardenId = searchParams.get("id") ?? "";
  const [name, setName] = useState("");
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [status, setStatus] = useState(true);
  const [is_default, setIsDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { showNotification } = useNotification();

  const { data: gardenData, loading: gardenLoading, error: gardenError } = useFetch(
    gardenId ? `${API_URL}/api/garden/${gardenId}` : null
  );
  const gardenResponse = gardenData as GardenResponse | null;
  const garden = gardenResponse?.garden;

  // Remplir le formulaire quand le jardin est chargé
  useEffect(() => {
    if (garden) {
      setName(garden.name);
      setWidth(garden.width);
      setHeight(garden.height);
      setStatus(garden.status);
      setIsDefault(garden.is_default);
    }
  }, [garden]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const canvasWidth = 400;
    const canvasHeight = 300;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const maxDimension = Math.max(width, height, 1);
    const scale = Math.min(
      (canvasWidth - 40) / maxDimension,
      (canvasHeight - 40) / maxDimension,
      10
    );

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    if (width > 0 && height > 0) {
      const gardenWidth = width * scale;
      const gardenHeight = height * scale;
      const x = (canvasWidth - gardenWidth) / 2;
      const y = (canvasHeight - gardenHeight) / 2;

      const gridStep = 1;
      const majorGridStep = 5;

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

      ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, gardenWidth, gardenHeight);
      ctx.shadowColor = "transparent";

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
    if (!gardenId) return;
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/garden/${gardenId}`, {
        method: "PUT",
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
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de la modification du jardin";
        setError(errorMessage);
        showNotification("error", errorMessage);
        return;
      }

      showNotification("success", "Jardin modifié avec succès !");
      router.push("/gardens");
    } catch (err) {
      let errorMsg = "";
      if (err instanceof TypeError && err.message.includes("fetch")) {
        errorMsg = "Erreur réseau: Impossible de contacter le serveur";
      } else if (err instanceof SyntaxError && err.message.includes("JSON")) {
        errorMsg =
          "Erreur: Le serveur a retourné une réponse invalide.";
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

  if (!gardenId) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <p className="text-[var(--text-secondary)]">Aucun jardin sélectionné.</p>
          <Link href="/gardens" className="mt-4 inline-block text-[var(--btn-primary2)] hover:underline">
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  if (gardenLoading === "Loading..." || (gardenId && !garden && !gardenError)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingPlant message="Chargement du jardin..." />
      </div>
    );
  }

  if (gardenError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <p className="text-[var(--alert)]">Erreur : {String(gardenError)}</p>
          <Link href="/gardens" className="mt-4 inline-block text-[var(--btn-primary2)] hover:underline">
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  if (!garden) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="text-center">
          <p className="text-[var(--text-secondary)]">Jardin introuvable.</p>
          <Link href="/gardens" className="mt-4 inline-block text-[var(--btn-primary2)] hover:underline">
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] py-4 sm:py-8 px-4">
      <div className="w-full max-w-4xl rounded-lg bg-[var(--bg-gradient)] p-4 sm:p-6 md:p-8 shadow-lg">
        <div className="mb-4 flex items-center gap-2">
          <Link
            href={`/gardens/${gardenId}`}
            className="text-sm text-[var(--text-secondary)] hover:text-[var(--btn-primary2)]"
          >
            ← Retour au jardin
          </Link>
        </div>
        <h1 className="mb-4 sm:mb-6 text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)]">
          Modifier le jardin
        </h1>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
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
                onChange={(e) => setStatus(e.target.value === "true")}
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
                Largeur (m)
              </label>
              <input
                id="width"
                type="number"
                min="0.1"
                step="0.1"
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
                Longueur (m)
              </label>
              <input
                id="height"
                type="number"
                min="0.1"
                step="0.1"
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
                onChange={(e) => setIsDefault(e.target.value === "true")}
                required
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[var(--bg-secondary)]"
              >
                <option value="true">Oui</option>
                <option value="false">Non</option>
              </select>
            </div>
            {error && (
              <Alert variant="error" title="Erreur">
                {error}
              </Alert>
            )}
            <Button type="submit" disabled={loading} className="w-full min-h-[44px]">
              {loading ? "Enregistrement..." : "Enregistrer les modifications"}
            </Button>
          </form>

          <div className="flex flex-col items-center justify-center min-w-0">
            <h2 className="mb-3 sm:mb-4 text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              Aperçu du jardin
            </h2>
            <Card className="w-full max-w-full overflow-x-auto">
              <canvas
                ref={canvasRef}
                className="rounded border border-gray-200 w-full max-w-[100%]"
              />
            </Card>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Échelle automatique selon les dimensions
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
