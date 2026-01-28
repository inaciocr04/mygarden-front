"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import useFetch from "../../../../services/useEffect";
import { useNotification } from "../../../../contexts/NotificationContext";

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
  const [posX, setPosX] = useState<number>(-1);
  const [posY, setPosY] = useState<number>(-1);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [plantLength, setPlantLength] = useState<number | "">("");
  const [plantWidth, setPlantWidth] = useState<number | "">("");
  const [plantSpacing, setPlantSpacing] = useState<number | "">("");
  const [plantHeight, setPlantHeight] = useState<number | "">("");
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
  const { showNotification } = useNotification();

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
      length?: number | null;
      width?: number | null;
      plant_id: {
        id?: number;
        name?: string;
        width?: number;
        height?: number;
        spacing?: number;
      };
    }>;
  } | null;
  const existingPlants = useMemo(
    () => existingPlantsResponse?.garden_plants || [],
    [existingPlantsResponse]
  );

  // Constante d'échelle de base
  const SCALE = 10; // 1 mètre = 10 pixels

  // Dessiner le canvas de positionnement
  useEffect(() => {
    const canvas = positionCanvasRef.current;
    if (!canvas || !garden) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fonction de conversion mètres vers pixels
    const metersToPixels = (meters: number) => meters * SCALE;

    // Calculer les dimensions du jardin en pixels
    const gardenWidthPx = metersToPixels(garden.width);
    const gardenHeightPx = metersToPixels(garden.height);

    // Dimensions du canvas : utiliser la taille du jardin + marges
    const margin = 20;
    const canvasWidth = Math.max(800, gardenWidthPx + margin * 2);
    const canvasHeight = Math.max(600, gardenHeightPx + margin * 2);
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Calculer la position de départ pour centrer le jardin (ou le mettre en haut à gauche avec marges)
    const offsetX = margin;
    const offsetY = margin;

    // Effacer le canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Dessiner le fond avec gradient
    const gradient = ctx.createLinearGradient(
      offsetX,
      offsetY,
      offsetX + gardenWidthPx,
      offsetY + gardenHeightPx
    );
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(offsetX, offsetY, gardenWidthPx, gardenHeightPx);

    // Dessiner la grille - correspond au placement des plantes (snap tous les mètres)
    const gridStep = 1; // 1 mètre - correspond au snap des plantes
    const majorGridStep = 5; // 5 mètres pour les lignes principales

    // Dessiner d'abord les lignes secondaires (plus fines) pour créer la grille de base
    ctx.strokeStyle = "#c8f5d0";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= garden.width; i += gridStep) {
      const x = offsetX + metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(x, offsetY);
      ctx.lineTo(x, offsetY + gardenHeightPx);
      ctx.stroke();
    }
    for (let i = 0; i <= garden.height; i += gridStep) {
      const y = offsetY + metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(offsetX, y);
      ctx.lineTo(offsetX + gardenWidthPx, y);
      ctx.stroke();
    }

    // Dessiner les lignes principales (plus épaisses et visibles) par-dessus
    ctx.strokeStyle = "#86efac";
    ctx.lineWidth = 2;
    for (let i = 0; i <= garden.width; i += majorGridStep) {
      const x = offsetX + metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(x, offsetY);
      ctx.lineTo(x, offsetY + gardenHeightPx);
      ctx.stroke();
    }
    for (let i = 0; i <= garden.height; i += majorGridStep) {
      const y = offsetY + metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(offsetX, y);
      ctx.lineTo(offsetX + gardenWidthPx, y);
      ctx.stroke();
    }

    // Dessiner les points d'intersection pour mieux visualiser où placer les plantes
    ctx.fillStyle = "#86efac";
    for (let i = 0; i <= garden.width; i += gridStep) {
      for (let j = 0; j <= garden.height; j += gridStep) {
        const x = offsetX + metersToPixels(i);
        const y = offsetY + metersToPixels(j);
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Dessiner les bordures du jardin
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 5;
    ctx.strokeRect(offsetX, offsetY, gardenWidthPx, gardenHeightPx);
    ctx.shadowColor = "transparent";

    // Dessiner les plantes existantes
    // Utiliser les dimensions personnalisées si disponibles, sinon les valeurs par défaut
    existingPlants.forEach((plant) => {
      // Utiliser length et width personnalisés si disponibles, sinon utiliser les valeurs par défaut
      const defaultSize = plant.plant_id.width ? plant.plant_id.width : 1;
      const plantLength = plant.length ?? defaultSize;
      const plantWidth = plant.width ?? defaultSize;
      const plantSpacing = plant.plant_id.spacing ?? 2;

      const plantLengthPx = metersToPixels(plantLength);
      const plantWidthPx = metersToPixels(plantWidth);
      const spacingPx = metersToPixels(plantSpacing);

      // Zone totale avec spacing
      const totalLengthPx = plantLengthPx + spacingPx * 2;
      const totalWidthPx = plantWidthPx + spacingPx * 2;

      // Aligner sur la grille : calculer le coin supérieur gauche aligné
      // pos_x et pos_y sont le centre, on calcule le coin supérieur gauche aligné sur la grille
      const gridStep = 1; // 1 mètre - correspond au pas de la grille
      const plantCenterX = plant.pos_x;
      const plantCenterY = plant.pos_y;

      // Calculer le coin supérieur gauche aligné sur la grille
      const topLeftX =
        Math.floor((plantCenterX - plantLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((plantCenterY - plantWidth / 2) / gridStep) * gridStep;

      const plantX = offsetX + metersToPixels(topLeftX);
      const plantY = offsetY + metersToPixels(topLeftY);

      // Dessiner la zone totale (avec spacing) en semi-transparent
      ctx.fillStyle = "#22c55e40";
      ctx.fillRect(
        plantX - spacingPx,
        plantY - spacingPx,
        totalLengthPx,
        totalWidthPx
      );

      // Bordure de la zone totale
      ctx.strokeStyle = "#16a34a60";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]); // Ligne pointillée
      ctx.strokeRect(
        plantX - spacingPx,
        plantY - spacingPx,
        totalLengthPx,
        totalWidthPx
      );
      ctx.setLineDash([]);

      // Dessiner la zone de la plante elle-même (sans spacing)
      ctx.fillStyle = "#22c55e80";
      ctx.fillRect(plantX, plantY, plantLengthPx, plantWidthPx);
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2;
      ctx.strokeRect(plantX, plantY, plantLengthPx, plantWidthPx);
    });

    // Fonction pour dessiner la prévisualisation
    const drawPreview = (
      centerX: number,
      centerY: number,
      isHover: boolean = false
    ) => {
      // Calculer les dimensions de la prévisualisation
      const defaultSize = 1; // Valeur par défaut
      const previewLength =
        plantLength !== "" ? Number(plantLength) : defaultSize;
      const previewWidth = plantWidth !== "" ? Number(plantWidth) : defaultSize;
      // Utiliser spacing personnalisé si fourni, sinon valeur par défaut de 2
      const previewSpacing = plantSpacing !== "" ? (typeof plantSpacing === "number" ? plantSpacing : Number(plantSpacing)) : 2;

      const previewLengthPx = metersToPixels(previewLength);
      const previewWidthPx = metersToPixels(previewWidth);
      const spacingPx = metersToPixels(previewSpacing);

      // Zone totale avec spacing
      const totalLengthPx = previewLengthPx + spacingPx * 2;
      const totalWidthPx = previewWidthPx + spacingPx * 2;

      // Aligner sur la grille : calculer le coin supérieur gauche aligné
      const gridStep = 1; // 1 mètre - correspond au pas de la grille
      const topLeftX =
        Math.floor((centerX - previewLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((centerY - previewWidth / 2) / gridStep) * gridStep;

      const plantX = offsetX + metersToPixels(topLeftX);
      const plantY = offsetY + metersToPixels(topLeftY);

      // Calculer le centre réel de la plante (après alignement sur la grille)
      const actualCenterX = topLeftX + previewLength / 2;
      const actualCenterY = topLeftY + previewWidth / 2;
      const centerXPx = offsetX + metersToPixels(actualCenterX);
      const centerYPx = offsetY + metersToPixels(actualCenterY);

      // Opacité différente pour hover vs position définie
      const opacity = isHover ? "40" : "80";
      const borderOpacity = isHover ? "60" : "FF";

      // Dessiner la zone totale (avec spacing) en semi-transparent, alignée sur la grille
      ctx.fillStyle = `#3b82f6${opacity}`;
      ctx.fillRect(
        plantX - spacingPx,
        plantY - spacingPx,
        totalLengthPx,
        totalWidthPx
      );

      // Bordure de la zone totale
      ctx.strokeStyle = `#3b82f6${borderOpacity}`;
      ctx.lineWidth = isHover ? 1.5 : 2;
      ctx.setLineDash([5, 5]); // Ligne pointillée
      ctx.strokeRect(
        plantX - spacingPx,
        plantY - spacingPx,
        totalLengthPx,
        totalWidthPx
      );
      ctx.setLineDash([]);

      // Dessiner la zone de la plante elle-même (sans spacing), alignée sur la grille
      ctx.fillStyle = `#3b82f6${isHover ? "80" : "CC"}`;
      ctx.fillRect(plantX, plantY, previewLengthPx, previewWidthPx);

      // Bordure de la plante
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = isHover ? 2 : 3;
      ctx.strokeRect(plantX, plantY, previewLengthPx, previewWidthPx);

      // Dessiner un curseur en forme de croix pour indiquer la position
      ctx.strokeStyle = isHover ? "#3b82f6" : "#2563eb";
      ctx.lineWidth = isHover ? 2 : 3;
      const crossSize = isHover ? 12 : 15;

      // Croix horizontale
      ctx.beginPath();
      ctx.moveTo(centerXPx - crossSize, centerYPx);
      ctx.lineTo(centerXPx + crossSize, centerYPx);
      ctx.stroke();

      // Croix verticale
      ctx.beginPath();
      ctx.moveTo(centerXPx, centerYPx - crossSize);
      ctx.lineTo(centerXPx, centerYPx + crossSize);
      ctx.stroke();

      // Cercle central
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(centerXPx, centerYPx, isHover ? 5 : 6, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = isHover ? "#3b82f6" : "#2563eb";
      ctx.lineWidth = isHover ? 2 : 2.5;
      ctx.stroke();
    };

    // Dessiner la prévisualisation au survol (si pas de position définie)
    if (hoverX !== null && hoverY !== null && posX < 0 && posY < 0) {
      drawPreview(hoverX, hoverY, true);
    }

    // Dessiner la prévisualisation à la position définie
    if (posX >= 0 && posY >= 0) {
      drawPreview(posX, posY, false);
    }
  }, [
    garden,
    posX,
    posY,
    existingPlants,
    plantLength,
    plantWidth,
    plantSpacing,
    hoverX,
    hoverY,
  ]);

  // Fonction pour vérifier les collisions
  // Utilise length et width pour les calculs (rectangles)
  const checkCollision = (
    x: number,
    y: number,
    plantLength: number,
    plantWidth: number,
    plantSpacing: number
  ): {
    valid: boolean;
    conflictingPlant: {
      id: number;
      pos_x: number;
      pos_y: number;
      length?: number | null;
      width?: number | null;
      plant_id: {
        id?: number;
        name?: string;
        width?: number;
        height?: number;
        spacing?: number;
      };
    } | null;
  } => {
    if (!garden) {
      return { valid: false, conflictingPlant: null };
    }

    // Calculer les limites de la nouvelle plante (rectangle)
    const totalLength = plantLength + plantSpacing * 2;
    const totalWidth = plantWidth + plantSpacing * 2;
    const bounds = {
      left: x - totalLength / 2,
      right: x + totalLength / 2,
      top: y - totalWidth / 2,
      bottom: y + totalWidth / 2,
    };

    // Vérifier les limites du jardin (rectangle)
    if (
      bounds.left < 0 ||
      bounds.right > garden.width ||
      bounds.top < 0 ||
      bounds.bottom > garden.height
    ) {
      return { valid: false, conflictingPlant: null };
    }

    // Vérifier les collisions avec les plantes existantes (collision de rectangles)
    for (const existingPlant of existingPlants) {
      // PRIORITÉ : Utiliser length et width du garden_plant si définis
      const existingDefaultSize = existingPlant.plant_id.width || 1;
      const existingLength =
        existingPlant.length !== null && existingPlant.length !== undefined
          ? existingPlant.length
          : existingDefaultSize;
      const existingWidth =
        existingPlant.width !== null && existingPlant.width !== undefined
          ? existingPlant.width
          : existingDefaultSize;
      const existingSpacing = existingPlant.plant_id.spacing || 2;

      const existingTotalLength = existingLength + existingSpacing * 2;
      const existingTotalWidth = existingWidth + existingSpacing * 2;

      const existingBounds = {
        left: existingPlant.pos_x - existingTotalLength / 2,
        right: existingPlant.pos_x + existingTotalLength / 2,
        top: existingPlant.pos_y - existingTotalWidth / 2,
        bottom: existingPlant.pos_y + existingTotalWidth / 2,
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
    // Utiliser les dimensions personnalisées si fournies, sinon les valeurs par défaut
    const defaultSize = 1; // Valeur par défaut du backend
    const finalLength = plantLength !== "" ? Number(plantLength) : defaultSize;
    const finalWidth = plantWidth !== "" ? Number(plantWidth) : defaultSize;
    const finalSpacing = plantSpacing !== "" ? Number(plantSpacing) : 2;

    // Vérifier que la position est définie
    if (posX < 0 || posY < 0) {
      setError(
        "⚠️ Veuillez définir une position dans le jardin en cliquant sur le plan."
      );
      setLoading(false);
      return;
    }

    const validation = checkCollision(
      posX,
      posY,
      finalLength,
      finalWidth,
      finalSpacing
    );
    if (!validation.valid) {
      if (validation.conflictingPlant) {
        const conflictPlant = validation.conflictingPlant;
        const conflictName = conflictPlant.plant_id?.name || "une plante";
        const conflictDefaultSize = conflictPlant.plant_id?.width || 1;
        const conflictLength = conflictPlant.length ?? conflictDefaultSize;
        const conflictWidth = conflictPlant.width ?? conflictDefaultSize;

        setError(
          `⚠️ Collision détectée ! Cette position entre en conflit avec la plante "${conflictName}" située à (${
            conflictPlant.pos_x
          }m, ${
            conflictPlant.pos_y
          }m) avec des dimensions de ${conflictLength.toFixed(
            1
          )}m × ${conflictWidth.toFixed(
            1
          )}m. Veuillez choisir une autre position.`
        );
      } else {
        setError(
          `⚠️ Position invalide ! La plante dépasse les limites du jardin (${garden?.width}m × ${garden?.height}m).`
        );
      }
      setLoading(false);
      return;
    }

    const requestData: {
      trefle_plant_id: number;
      status_id: number;
      garden_id: number;
      pos_x: number;
      pos_y: number;
      planted_on: string;
      notes: string;
      length?: number;
      width?: number;
      spacing?: number;
      height?: number;
    } = {
      trefle_plant_id: treflePlantId,
      status_id: statusId,
      garden_id: Number(gardenId),
      pos_x: posX,
      pos_y: posY,
      planted_on: plantedOn,
      notes: notes || "",
    };

    // Ajouter length, width, spacing et height si fournis
    if (plantLength !== "") {
      requestData.length = Number(plantLength);
    }
    if (plantWidth !== "") {
      requestData.width = Number(plantWidth);
    }
    if (plantSpacing !== "" && plantSpacing !== null) {
      requestData.spacing = Number(plantSpacing);
    }
    if (plantHeight !== "" && plantHeight !== null) {
      requestData.height = Number(plantHeight);
    }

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
        const errorMsg = `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText}. Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`;
        setError(errorMsg);
        showNotification("error", errorMsg);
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
        const errorMsg = `${errorMessage}${
          errorDetails ? ` - ${errorDetails}` : ""
        }`;
        setError(errorMsg);
        showNotification("error", errorMsg);
        console.log("=== FIN SOUMISSION - ÉCHEC ===");
        return;
      }

      console.log("✓✓✓ SUCCÈS ✓✓✓");
      console.log("  Plante ajoutée au jardin avec succès");
      console.log("  Données retournées:", data);
      console.log("=== FIN SOUMISSION - SUCCÈS ===");

      // Afficher une notification de succès
      showNotification("success", "Plante ajoutée au jardin avec succès !");

      // Rediriger vers la page du jardin
      router.push(`/gardens/${gardenId}`);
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
    <div className="min-h-screen bg-[var(--bg-primary)] py-4 sm:py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-4 sm:mb-8">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] mb-1 sm:mb-2">
            Ajouter une plante au jardin
          </h1>
          {garden && (
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Jardin: <strong>{garden.name}</strong> ({garden.width}m ×{" "}
              {garden.height}m)
            </p>
          )}
        </div>

        {/* Recherche */}
        <div className="mb-4 sm:mb-6 bg-[var(--bg-gradient)] rounded-lg shadow-md p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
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
            className="w-full min-h-[44px] rounded-md border border-gray-300 px-3 py-2 text-base text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
          />
          {trefleData?.meta && (
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {trefleData.meta.total.toLocaleString()} plante(s) trouvée(s)
            </p>
          )}
        </div>

        {/* Affichage des plantes en grille */}
        {loadingPlants && (
          <div className="text-center py-12">
            <div className="flex items-center justify-center gap-2 text-[var(--text-secondary)]">
              <span className="animate-spin">⏳</span>
              <span>Chargement des plantes...</span>
            </div>
          </div>
        )}

        {trefleError && (
          <div className="rounded-md bg-[var(--alert)]/20 p-4 text-sm text-[var(--text-primary)] border border-[var(--alert)] mb-6">
            <strong>Erreur:</strong> {trefleError}
          </div>
        )}

        {!loadingPlants && !trefleError && treflePlants.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[var(--text-secondary)]">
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
                className={`bg-[var(--bg-secondary)] rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-all cursor-pointer ${
                  treflePlantId === plant.id
                    ? "border-[var(--btn-primary2)] ring-2 ring-[var(--btn-primary2)]/30"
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
                  <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">
                    {plant.common_name || plant.scientific_name}
                  </h3>
                  {plant.common_name && plant.scientific_name && (
                    <p className="text-sm text-[var(--text-secondary)] italic mb-3">
                      {plant.scientific_name}
                    </p>
                  )}
                  <div className="space-y-1 text-sm">
                    {plant.family && (
                      <div>
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Famille:
                        </span>{" "}
                        <span className="text-[var(--text-secondary)]">
                          {plant.family}
                        </span>
                      </div>
                    )}
                    {plant.genus && (
                      <div>
                        <span className="font-semibold text-[var(--text-secondary)]">
                          Genre:
                        </span>{" "}
                        <span className="text-[var(--text-secondary)]">
                          {plant.genus}
                        </span>
                      </div>
                    )}
                  </div>
                  {treflePlantId === plant.id && (
                    <div className="mt-3 px-3 py-1 bg-[var(--btn-primary2)]/20 text-[var(--text-primary)] border border-[var(--btn-primary2)] rounded text-sm font-semibold">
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
          <div className="flex flex-wrap justify-center items-center gap-2 sm:gap-4 mb-6 sm:mb-8">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Première
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Précédent
            </button>
            <span className="text-sm sm:text-base text-[var(--text-secondary)] px-2">
              Page {page}
              {trefleData.meta &&
                ` / ${Math.ceil(trefleData.meta.total / 20)}`}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!trefleData.links.next}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Suivant
            </button>
          </div>
        )}

        {/* Formulaire pour les autres champs */}
        <form
          onSubmit={handleSubmit}
          className="bg-[var(--bg-gradient)] rounded-lg shadow-md p-4 sm:p-6 space-y-4"
        >
          {!treflePlantId && (
            <div className="rounded-md bg-[var(--warning)]/20 p-3 text-sm text-[var(--text-primary)] border border-[var(--warning)]">
              <strong>Attention:</strong> Veuillez sélectionner une plante
              ci-dessus en cliquant sur une carte.
            </div>
          )}

          {treflePlantId > 0 && selectedPlant && (
            <div className="rounded-md bg-[var(--success)]/20 p-3 text-sm text-[var(--text-primary)] border border-[var(--success)]">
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
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Statut
            </label>
            {statusesLoading === "Loading..." && (
              <p className="text-sm text-gray-500">Chargement des statuts...</p>
            )}
            {statusesError && (
              <div className="rounded-md bg-[var(--alert)]/20 p-2 text-sm text-[var(--text-primary)] border border-[var(--alert)] mb-2">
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
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7] disabled:opacity-50 disabled:cursor-not-allowed"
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
              <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                Position dans le jardin
              </label>
              <p className="text-xs text-[var(--text-secondary)] mb-2">
                Cliquez sur le jardin ci-dessous pour définir la position, ou
                saisissez les coordonnées manuellement
              </p>
              <div className="relative border border-gray-300 rounded-lg overflow-hidden bg-[var(--bg-secondary)]">
                <canvas
                  ref={positionCanvasRef}
                  onClick={(e) => {
                    const canvas = positionCanvasRef.current;
                    if (!canvas || !garden) return;

                    const rect = canvas.getBoundingClientRect();
                    // Coordonnées du clic par rapport au canvas (en pixels de l'écran)
                    const clickX = e.clientX - rect.left;
                    const clickY = e.clientY - rect.top;

                    // Le canvas peut être redimensionné par CSS, on doit tenir compte du ratio
                    const scaleX = canvas.width / rect.width;
                    const scaleY = canvas.height / rect.height;

                    // Convertir les coordonnées du clic en pixels du canvas
                    const canvasClickX = clickX * scaleX;
                    const canvasClickY = clickY * scaleY;

                    // Le jardin est positionné avec un offset (margin)
                    const margin = 20;
                    const gardenOffsetX = margin;
                    const gardenOffsetY = margin;

                    // Soustraire l'offset pour obtenir la position relative au jardin
                    const relativeX = canvasClickX - gardenOffsetX;
                    const relativeY = canvasClickY - gardenOffsetY;

                    // Convertir les pixels du jardin en mètres (SCALE = 10 pixels par mètre)
                    let newX = relativeX / SCALE;
                    let newY = relativeY / SCALE;

                    // Aligner sur la grille (snap aux intersections)
                    const gridStep = 1; // 1 mètre
                    newX = Math.round(newX / gridStep) * gridStep;
                    newY = Math.round(newY / gridStep) * gridStep;

                    // S'assurer que les positions sont dans les limites
                    newX = Math.max(0, Math.min(newX, garden.width));
                    newY = Math.max(0, Math.min(newY, garden.height));

                    setPosX(newX);
                    setPosY(newY);
                    setHoverX(null);
                    setHoverY(null);
                  }}
                  onMouseMove={(e) => {
                    const canvas = positionCanvasRef.current;
                    if (!canvas || !garden) return;

                    const rect = canvas.getBoundingClientRect();
                    const mouseX = e.clientX - rect.left;
                    const mouseY = e.clientY - rect.top;

                    const scaleX = canvas.width / rect.width;
                    const scaleY = canvas.height / rect.height;

                    const canvasMouseX = mouseX * scaleX;
                    const canvasMouseY = mouseY * scaleY;

                    const margin = 20;
                    const relativeX = canvasMouseX - margin;
                    const relativeY = canvasMouseY - margin;

                    let hoverXValue = relativeX / SCALE;
                    let hoverYValue = relativeY / SCALE;

                    // Aligner sur la grille
                    const gridStep = 1;
                    hoverXValue = Math.round(hoverXValue / gridStep) * gridStep;
                    hoverYValue = Math.round(hoverYValue / gridStep) * gridStep;

                    // Vérifier si dans les limites du jardin
                    if (
                      hoverXValue >= 0 &&
                      hoverXValue <= garden.width &&
                      hoverYValue >= 0 &&
                      hoverYValue <= garden.height
                    ) {
                      setHoverX(hoverXValue);
                      setHoverY(hoverYValue);
                    } else {
                      setHoverX(null);
                      setHoverY(null);
                    }
                  }}
                  onMouseLeave={() => {
                    setHoverX(null);
                    setHoverY(null);
                  }}
                  className="w-full"
                  style={{
                    maxWidth: "100%",
                    height: "auto",
                    touchAction: "none",
                    cursor: "crosshair",
                  }}
                />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pos_x"
                    className="block text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Position X (m)
                  </label>
                  <input
                    id="pos_x"
                    type="number"
                    step="1"
                    min="0"
                    max={garden.width}
                    value={posX >= 0 ? posX : ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      setPosX(value === "" ? -1 : Math.round(Number(value)));
                    }}
                    placeholder="Cliquez sur le plan"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Max: {garden.width}m
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="pos_y"
                    className="block text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Position Y (m)
                  </label>
                  <input
                    id="pos_y"
                    type="number"
                    step="1"
                    min="0"
                    max={garden.height}
                    value={posY >= 0 ? posY : ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      setPosY(value === "" ? -1 : Math.round(Number(value)));
                    }}
                    placeholder="Cliquez sur le plan"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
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
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Position X (m)
                </label>
                <input
                  id="pos_x"
                  type="number"
                  step="1"
                  min="0"
                  max={100}
                  value={posX >= 0 ? posX : ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPosX(value === "" ? -1 : Math.round(Number(value)));
                  }}
                  placeholder="Cliquez sur le plan"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
                />
              </div>

              <div>
                <label
                  htmlFor="pos_y"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Position Y (m)
                </label>
                <input
                  id="pos_y"
                  type="number"
                  step="1"
                  min="0"
                  max={100}
                  value={posY >= 0 ? posY : ""}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPosY(value === "" ? -1 : Math.round(Number(value)));
                  }}
                  placeholder="Cliquez sur le plan"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
                />
              </div>
            </>
          )}

          {/* Dimensions personnalisées */}
          <div>
            <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              Dimensions de la rangée (optionnel)
            </label>
            <p className="text-xs text-[var(--text-secondary)] mb-3">
              Laissez vide pour utiliser les dimensions par défaut de la plante.
              Par exemple, pour créer une ligne de 10m de tomates, définissez la
              longueur à 10m.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="plant_length"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Longueur (m)
                </label>
                <input
                  id="plant_length"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={plantLength}
                  onChange={(e) =>
                    setPlantLength(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="Longueur"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Dimension horizontale (axe X)
                </p>
              </div>
              <div>
                <label
                  htmlFor="plant_width"
                  className="block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Largeur (m)
                </label>
                <input
                  id="plant_width"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={plantWidth}
                  onChange={(e) =>
                    setPlantWidth(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="Largeur"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Dimension verticale (axe Y)
                </p>
              </div>
            </div>
          </div>

          {/* Espacement et Hauteur */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="plant_spacing"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Espacement (m) (optionnel)
              </label>
              <input
                id="plant_spacing"
                type="number"
                step="0.1"
                min="0"
                value={plantSpacing}
                onChange={(e) =>
                  setPlantSpacing(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                placeholder="Espacement"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
              />
              <p className="mt-1 text-xs text-gray-500">
                Espacement entre les plantes
              </p>
            </div>
            <div>
              <label
                htmlFor="plant_height"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Hauteur (m) (optionnel)
              </label>
              <input
                id="plant_height"
                type="number"
                step="0.1"
                min="0"
                value={plantHeight}
                onChange={(e) =>
                  setPlantHeight(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                placeholder="Hauteur"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
              />
              <p className="mt-1 text-xs text-gray-500">
                Hauteur pour la vue 3D
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="planted_on"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Date de plantation
            </label>
            <input
              id="planted_on"
              type="date"
              value={plantedOn}
              onChange={(e) => setPlantedOn(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] bg-[#fafaf7]"
            />
          </div>

          {error && (
            <div className="rounded-md bg-[var(--alert)]/20 p-3 text-sm text-[var(--text-primary)] border border-[var(--alert)]">
              <strong>Erreur:</strong> {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 rounded-md border border-gray-300 bg-[var(--bg-secondary)] px-4 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)] focus:ring-offset-2bg-[var(--bg-secondary)]hover:bg-zinc-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Ajout..." : "Ajouter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
