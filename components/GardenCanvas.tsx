"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface GardenPlant {
  id: number;
  plant_id: {
    id: number;
    name: string;
    type_id: {
      id: number;
      name: string;
    } | null;
    width?: number;
    height?: number;
    spacing?: number;
  };
  pos_x: number;
  pos_y: number;
  length?: number | null;
  width?: number | null;
  planted_on: string;
  expected_harvest: string;
  notes: string;
  status_id: {
    id: number;
    name: string;
  } | null;
}

interface GardenCanvasProps {
  width: number; // Largeur du jardin en mètres
  height: number; // Hauteur du jardin en mètres
  plants: GardenPlant[];
  onPlantClick?: (plant: GardenPlant) => void;
  onPlantMove?: (plantId: number, newX: number, newY: number) => Promise<void>;
  editable?: boolean; // Si true, permet de déplacer les plantes
}

const SCALE = 50; // 50 pixels par mètre
const PLANT_SIZE = 20; // Taille par défaut des plantes en pixels

export default function GardenCanvas({
  width,
  height,
  plants,
  onPlantClick,
  onPlantMove,
  editable = false,
}: GardenCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const minimapContainerRef = useRef<HTMLDivElement>(null);
  const [selectedPlant, setSelectedPlant] = useState<number | null>(null);
  const [draggedPlant, setDraggedPlant] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(
    null
  );
  const [dragPosition, setDragPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [zoom, setZoom] = useState<number>(1); // Niveau de zoom (1 = 100%)
  const [hoveredPlant, setHoveredPlant] = useState<GardenPlant | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isMoving, setIsMoving] = useState<boolean>(false);

  const baseCanvasWidth = width * SCALE;
  const baseCanvasHeight = height * SCALE;
  const canvasWidth = baseCanvasWidth * zoom;
  const canvasHeight = baseCanvasHeight * zoom;

  // Convertir les coordonnées réelles (mètres) en coordonnées canvas (pixels avec zoom)
  const metersToPixels = useCallback(
    (meters: number) => meters * SCALE * zoom,
    [zoom]
  );

  // Convertir les coordonnées canvas (pixels) en coordonnées réelles (mètres)
  const pixelsToMeters = useCallback(
    (pixels: number) => pixels / (SCALE * zoom),
    [zoom]
  );

  // Convertir les coordonnées de la souris en coordonnées canvas
  const getCanvasCoordinates = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const container = containerRef.current;
    if (!container) return null;

    // Prendre en compte le scroll du conteneur
    const x = clientX - rect.left + container.scrollLeft;
    const y = clientY - rect.top + container.scrollTop;

    return { x, y };
  };

  // Dessiner le jardin et les plantes
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Effacer le canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ne pas appliquer de translation - toujours afficher tout le jardin
    ctx.save();

    // Dessiner le fond du jardin avec un gradient plus vibrant
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Dessiner la grille (lignes principales tous les 5 mètres)
    const gridStep = 1; // 1 mètre - correspond au snap des plantes
    const majorGridStep = 5; // 5 mètres pour les lignes principales

    // Dessiner d'abord les lignes secondaires (plus fines) pour créer la grille de base
    ctx.strokeStyle = "#c8f5d0";
    ctx.lineWidth = 0.5 / zoom;
    for (let i = 0; i <= width; i += gridStep) {
      const x = metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
    }
    for (let i = 0; i <= height; i += gridStep) {
      const y = metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
      ctx.stroke();
    }

    // Dessiner les lignes principales (plus épaisses et visibles) par-dessus
    ctx.strokeStyle = "#86efac";
    ctx.lineWidth = 2 / zoom;
    for (let i = 0; i <= width; i += majorGridStep) {
      const x = metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
    }
    for (let i = 0; i <= height; i += majorGridStep) {
      const y = metersToPixels(i);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasWidth, y);
      ctx.stroke();
    }

    // Dessiner les points d'intersection pour mieux visualiser où placer les plantes
    ctx.fillStyle = "#86efac";
    for (let i = 0; i <= width; i += gridStep) {
      for (let j = 0; j <= height; j += gridStep) {
        const x = metersToPixels(i);
        const y = metersToPixels(j);
        ctx.beginPath();
        ctx.arc(x, y, 1.5 / zoom, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Dessiner les bordures du jardin avec ombre et style amélioré
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 6 / zoom;
    ctx.shadowOffsetX = 3 / zoom;
    ctx.shadowOffsetY = 3 / zoom;
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 5 / zoom;
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);
    ctx.shadowColor = "transparent";

    // Dessiner les plantes
    plants.forEach((plant) => {
      // Calculer la taille de la plante avec spacing
      // PRIORITÉ : Utiliser length et width du garden_plant si définis, sinon les valeurs par défaut de la plante
      const defaultSize = plant.plant_id.width
        ? plant.plant_id.width
        : PLANT_SIZE / SCALE; // Convertir PLANT_SIZE en mètres

      // Utiliser les valeurs du garden_plant en priorité (même si null, on vérifie explicitement)
      const plantLength =
        plant.length !== null && plant.length !== undefined
          ? plant.length
          : defaultSize;
      const plantWidth =
        plant.width !== null && plant.width !== undefined
          ? plant.width
          : defaultSize;

      const plantLengthPx = metersToPixels(plantLength);
      const plantWidthPx = metersToPixels(plantWidth);
      const plantSpacing = plant.plant_id.spacing
        ? metersToPixels(plant.plant_id.spacing)
        : metersToPixels(0.1);

      // Zone totale occupée (plante + spacing de chaque côté)
      const totalLength = plantLengthPx + plantSpacing * 2;
      const totalWidth = plantWidthPx + plantSpacing * 2;

      // Couleur selon le statut ou par défaut (couleurs plus vives et contrastées)
      let color = "#22c55e"; // Vert plus vif
      let borderColor = "#16a34a"; // Bordure vert foncé
      if (plant.status_id) {
        const statusName = plant.status_id.name.toLowerCase();
        if (statusName.includes("malade") || statusName.includes("mort")) {
          color = "#ef4444"; // Rouge vif
          borderColor = "#dc2626"; // Rouge foncé
        } else if (statusName.includes("récolte")) {
          color = "#f59e0b"; // Orange vif
          borderColor = "#d97706"; // Orange foncé
        } else if (statusName.includes("croissance")) {
          color = "#3b82f6"; // Bleu vif
          borderColor = "#2563eb"; // Bleu foncé
        }
      }

      // Dessiner l'ombre de la zone totale
      ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
      ctx.shadowBlur = 3 / zoom;
      ctx.shadowOffsetX = 2 / zoom;
      ctx.shadowOffsetY = 2 / zoom;

      // Aligner les plantes sur la grille : ajuster pour que les bords correspondent aux lignes
      // pos_x et pos_y sont le centre, on calcule le coin supérieur gauche aligné sur la grille
      const gridStep = 1; // 1 mètre - correspond au pas de la grille
      let plantCenterX, plantCenterY;

      if (draggedPlant === plant.id && dragPosition) {
        // Si en cours de déplacement, convertir la position de drag (en pixels) en mètres
        plantCenterX = pixelsToMeters(dragPosition.x);
        plantCenterY = pixelsToMeters(dragPosition.y);
      } else {
        plantCenterX = plant.pos_x;
        plantCenterY = plant.pos_y;
      }

      // Calculer le coin supérieur gauche aligné sur la grille
      // Le coin supérieur gauche = centre - (dimension / 2), arrondi à la grille
      // Cela garantit que les bords de la plante correspondent aux lignes de la grille
      const topLeftX =
        Math.floor((plantCenterX - plantLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((plantCenterY - plantWidth / 2) / gridStep) * gridStep;

      const plantX = metersToPixels(topLeftX);
      const plantY = metersToPixels(topLeftY);

      // Dessiner la zone totale occupée (rectangle avec spacing) - plus visible
      ctx.fillStyle = color + "60"; // 60 = 37.5% d'opacité pour plus de transparence
      ctx.fillRect(
        plantX - plantSpacing,
        plantY - plantSpacing,
        totalLength,
        totalWidth
      );

      // Dessiner la bordure de la zone avec style amélioré
      ctx.strokeStyle = borderColor + "CC"; // Plus opaque
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([]);
      ctx.strokeRect(
        plantX - plantSpacing,
        plantY - plantSpacing,
        totalLength,
        totalWidth
      );

      // Ombre pour la plante principale
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = 5 / zoom;
      ctx.shadowOffsetX = 2 / zoom;
      ctx.shadowOffsetY = 2 / zoom;

      // Dessiner la zone de la plante elle-même (sans spacing) avec gradient
      // Utiliser un rectangle basé sur length et width, aligné sur la grille
      const plantGradient = ctx.createLinearGradient(
        plantX,
        plantY,
        plantX + plantLengthPx,
        plantY + plantWidthPx
      );
      plantGradient.addColorStop(0, color);
      plantGradient.addColorStop(1, borderColor);
      ctx.fillStyle = plantGradient;
      ctx.fillRect(plantX, plantY, plantLengthPx, plantWidthPx);

      // Bordure de la plante plus épaisse et visible
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.5 / zoom;
      ctx.setLineDash([]);
      ctx.strokeRect(plantX, plantY, plantLengthPx, plantWidthPx);

      // Réinitialiser l'ombre
      ctx.shadowColor = "transparent";

      // Si la plante est sélectionnée ou en cours de déplacement
      if (selectedPlant === plant.id || draggedPlant === plant.id) {
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 4 / zoom;
        ctx.setLineDash([8 / zoom, 4 / zoom]);
        ctx.strokeRect(
          plantX - plantSpacing - 3 / zoom,
          plantY - plantSpacing - 3 / zoom,
          totalLength + 6 / zoom,
          totalWidth + 6 / zoom
        );
        ctx.setLineDash([]);
      }

      // Surbrillance si survolée (plus visible)
      if (hoveredPlant?.id === plant.id) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3 / zoom;
        ctx.setLineDash([6 / zoom, 3 / zoom]);
        ctx.strokeRect(
          plantX - plantSpacing - 6 / zoom,
          plantY - plantSpacing - 6 / zoom,
          totalLength + 12 / zoom,
          totalWidth + 12 / zoom
        );
        ctx.setLineDash([]);
      }

      // Dessiner le nom de la plante et ses dimensions (seulement si zoom suffisant)
      if (zoom >= 0.5) {
        const displayName =
          plant.plant_id.name.length > 12
            ? plant.plant_id.name.substring(0, 12) + "..."
            : plant.plant_id.name;

        // Formater les dimensions
        const dimensionsText = `${plantLength.toFixed(
          1
        )}m × ${plantWidth.toFixed(1)}m`;

        // Mesurer le texte
        const fontSize = Math.max(8, 10 * zoom);
        ctx.font = `${fontSize}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Mesurer le nom
        const nameMetrics = ctx.measureText(displayName);
        const nameWidth = nameMetrics.width;

        // Mesurer les dimensions
        ctx.font = `${Math.max(7, 8 * zoom)}px Arial`;
        const dimMetrics = ctx.measureText(dimensionsText);
        const dimWidth = dimMetrics.width;

        // Largeur totale du texte
        const textWidth = Math.max(nameWidth, dimWidth);
        const lineHeight = fontSize * 1.2;
        const textHeight = fontSize + lineHeight; // Nom + dimensions

        // Position du texte au centre de la plante (pas au coin)
        const textX = plantX + plantLengthPx / 2;
        const textY = plantY + plantWidthPx / 2;

        // Dessiner un fond avec bordure pour le texte (plus visible)
        const padding = 6 / zoom;
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.fillRect(
          textX - textWidth / 2 - padding,
          textY - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        // Bordure autour du texte
        ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
        ctx.lineWidth = 1 / zoom;
        ctx.strokeRect(
          textX - textWidth / 2 - padding,
          textY - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        // Dessiner le nom avec ombre pour plus de lisibilité
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 2 / zoom;
        ctx.shadowOffsetX = 1 / zoom;
        ctx.shadowOffsetY = 1 / zoom;
        ctx.font = `${fontSize}px Arial`;
        ctx.fillStyle = "#1f2937";
        ctx.fillText(displayName, textX, textY - lineHeight / 2);

        // Dessiner les dimensions
        ctx.font = `${Math.max(7, 8 * zoom)}px Arial`;
        ctx.fillStyle = "#4b5563";
        ctx.fillText(dimensionsText, textX, textY + lineHeight / 2);

        ctx.shadowColor = "transparent";
      }
    });

    ctx.restore();
  }, [
    plants,
    selectedPlant,
    draggedPlant,
    dragPosition,
    width,
    height,
    zoom,
    hoveredPlant,
    canvasWidth,
    canvasHeight,
    metersToPixels,
    pixelsToMeters,
  ]);

  // Obtenir la plante à une position donnée (coordonnées canvas)
  const getPlantAtPosition = (x: number, y: number): GardenPlant | null => {
    for (const plant of plants) {
      const plantX = metersToPixels(plant.pos_x);
      const plantY = metersToPixels(plant.pos_y);

      // PRIORITÉ : Utiliser length et width du garden_plant si définis, sinon les valeurs par défaut de la plante
      const defaultSize = plant.plant_id.width
        ? plant.plant_id.width
        : PLANT_SIZE / SCALE;

      // Utiliser les valeurs du garden_plant en priorité (même si null, on vérifie explicitement)
      const plantLength =
        plant.length !== null && plant.length !== undefined
          ? plant.length
          : defaultSize;
      const plantWidth =
        plant.width !== null && plant.width !== undefined
          ? plant.width
          : defaultSize;

      const plantLengthPx = metersToPixels(plantLength);
      const plantWidthPx = metersToPixels(plantWidth);
      const plantSpacing = plant.plant_id.spacing
        ? metersToPixels(plant.plant_id.spacing)
        : metersToPixels(0.1);
      const totalLength = plantLengthPx + plantSpacing * 2;
      const totalWidth = plantWidthPx + plantSpacing * 2;

      // Vérifier si le point est dans le rectangle
      const left = plantX - totalLength / 2;
      const right = plantX + totalLength / 2;
      const top = plantY - totalWidth / 2;
      const bottom = plantY + totalWidth / 2;

      if (x >= left && x <= right && y >= top && y <= bottom) {
        return plant;
      }
    }
    return null;
  };

  // Gérer le clic sur le canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (draggedPlant !== null) return;

    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    if (!coords) return;

    const plant = getPlantAtPosition(coords.x, coords.y);
    if (plant) {
      setSelectedPlant(plant.id);
      if (onPlantClick) {
        onPlantClick(plant);
      }
    } else {
      setSelectedPlant(null);
    }
  };

  // Gérer le début du drag
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    if (!coords) return;

    if (!editable) return;

    const plant = getPlantAtPosition(coords.x, coords.y);
    if (plant) {
      setDraggedPlant(plant.id);
      setSelectedPlant(plant.id);
      const plantX = metersToPixels(plant.pos_x);
      const plantY = metersToPixels(plant.pos_y);
      setDragOffset({
        x: coords.x - plantX,
        y: coords.y - plantY,
      });
    }
  };

  // Gérer le mouvement de la souris
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Le pan n'est plus utilisé pour le canvas principal - tout est toujours visible
    // Le pan est uniquement utilisé pour la minimap

    // Gérer le drag de plante
    if (editable && draggedPlant !== null && dragOffset !== null) {
      const coords = getCanvasCoordinates(e.clientX, e.clientY);
      if (!coords) return;

      const x = coords.x - dragOffset.x;
      const y = coords.y - dragOffset.y;

      // Limiter aux bordures du jardin
      const maxX = canvasWidth;
      const maxY = canvasHeight;
      let clampedX = Math.max(0, Math.min(x, maxX));
      let clampedY = Math.max(0, Math.min(y, maxY));

      // Aligner le centre sur la grille (snap aux intersections)
      const gridStep = 1; // 1 mètre
      const gridStepPixels = metersToPixels(gridStep);
      const snappedX = Math.round(clampedX / gridStepPixels) * gridStepPixels;
      const snappedY = Math.round(clampedY / gridStepPixels) * gridStepPixels;

      // S'assurer que les positions snapées sont toujours dans les limites
      clampedX = Math.max(0, Math.min(snappedX, maxX));
      clampedY = Math.max(0, Math.min(snappedY, maxY));

      setDragPosition({ x: clampedX, y: clampedY });
      draw();
      return;
    }

    // Gérer le hover pour le tooltip
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    if (coords) {
      const plant = getPlantAtPosition(coords.x, coords.y);
      if (plant !== hoveredPlant) {
        setHoveredPlant(plant);
        if (plant) {
          // Positionner le tooltip directement sur la plante
          const canvas = canvasRef.current;
          const scrollContainer = containerRef.current;
          if (canvas && scrollContainer) {
            const canvasRect = canvas.getBoundingClientRect();
            // Position de la plante en pixels canvas (avec zoom)
            const plantX = metersToPixels(plant.pos_x);
            const plantY = metersToPixels(plant.pos_y);
            // Position écran = position du canvas dans le viewport + position de la plante - scroll
            const scrollLeft = scrollContainer.scrollLeft;
            const scrollTop = scrollContainer.scrollTop;
            const screenX = canvasRect.left + plantX - scrollLeft;
            const screenY = canvasRect.top + plantY - scrollTop;
            setTooltipPosition({
              x: screenX,
              y: screenY,
            });
          } else {
            setTooltipPosition({ x: e.clientX, y: e.clientY });
          }
        } else {
          setTooltipPosition(null);
        }
        draw();
      } else if (plant) {
        // Mettre à jour la position du tooltip pour suivre la plante
        const canvas = canvasRef.current;
        const scrollContainer = containerRef.current;
        if (canvas && scrollContainer) {
          const canvasRect = canvas.getBoundingClientRect();
          const plantX = metersToPixels(plant.pos_x);
          const plantY = metersToPixels(plant.pos_y);
          const scrollLeft = scrollContainer.scrollLeft;
          const scrollTop = scrollContainer.scrollTop;
          const screenX = canvasRect.left + plantX - scrollLeft;
          const screenY = canvasRect.top + plantY - scrollTop;
          setTooltipPosition({
            x: screenX,
            y: screenY,
          });
        } else {
          setTooltipPosition({ x: e.clientX, y: e.clientY });
        }
      }
    }
  };

  // Gérer la fin du drag
  const handleMouseUp = async () => {
    // Le pan n'est plus utilisé pour le canvas principal

    if (!editable || draggedPlant === null || dragOffset === null) return;

    // Utiliser directement la position snapée du drag si elle existe
    if (!dragPosition) return;

    // Convertir la position snapée (en pixels) en mètres
    const newX = pixelsToMeters(dragPosition.x);
    const newY = pixelsToMeters(dragPosition.y);

    // Sauvegarder l'ID de la plante déplacée avant de réinitialiser
    const movedPlantId = draggedPlant;
    setDraggedPlant(null);
    setDragOffset(null);
    setDragPosition(null);

    // Appeler la fonction de déplacement avec indicateur de chargement
    if (onPlantMove) {
      setIsMoving(true);
      try {
        await onPlantMove(movedPlantId, newX, newY);
      } catch (error) {
        console.error("Erreur lors du déplacement:", error);
      } finally {
        setIsMoving(false);
      }
    }
  };

  // Fonctions de contrôle du zoom
  const handleZoomIn = () => {
    const newZoom = Math.min(5, zoom * 1.2);
    setZoom(newZoom);
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(0.1, zoom * 0.8);
    setZoom(newZoom);
  };

  const handleResetZoom = () => {
    setZoom(1);
    // Réinitialiser le scroll du conteneur
    if (containerRef.current) {
      containerRef.current.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    }
  };

  // Dessiner la minimap
  const drawMinimap = useCallback(() => {
    const minimapCanvas = minimapRef.current;
    if (!minimapCanvas) return;

    const ctx = minimapCanvas.getContext("2d");
    if (!ctx) return;

    // Taille de la minimap (fixe, par exemple 200x200)
    const minimapSize = 200;
    const minimapScale = Math.min(
      minimapSize / (width * SCALE),
      minimapSize / (height * SCALE)
    );

    minimapCanvas.width = minimapSize;
    minimapCanvas.height = height * SCALE * minimapScale;

    // Fond
    ctx.fillStyle = "#f0fdf4";
    ctx.fillRect(0, 0, minimapCanvas.width, minimapCanvas.height);

    // Dessiner la grille simplifiée
    ctx.strokeStyle = "#c8f5d0";
    ctx.lineWidth = 0.5;
    const gridStep = 5; // Lignes tous les 5 mètres
    for (let i = 0; i <= width; i += gridStep) {
      const x = i * SCALE * minimapScale;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, minimapCanvas.height);
      ctx.stroke();
    }
    for (let i = 0; i <= height; i += gridStep) {
      const y = i * SCALE * minimapScale;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(minimapCanvas.width, y);
      ctx.stroke();
    }

    // Dessiner les plantes (simplifiées)
    plants.forEach((plant) => {
      const defaultSize = plant.plant_id.width
        ? plant.plant_id.width
        : PLANT_SIZE / SCALE;
      const plantLength =
        plant.length !== null && plant.length !== undefined
          ? plant.length
          : defaultSize;
      const plantWidth =
        plant.width !== null && plant.width !== undefined
          ? plant.width
          : defaultSize;

      const gridStep = 1;
      const plantCenterX = plant.pos_x;
      const plantCenterY = plant.pos_y;
      const topLeftX =
        Math.floor((plantCenterX - plantLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((plantCenterY - plantWidth / 2) / gridStep) * gridStep;

      const x = topLeftX * SCALE * minimapScale;
      const y = topLeftY * SCALE * minimapScale;
      const w = plantLength * SCALE * minimapScale;
      const h = plantWidth * SCALE * minimapScale;

      ctx.fillStyle = "#22c55e";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y, w, h);
    });

    // Dessiner le rectangle de la zone visible (viewport)
    const container = containerRef.current;
    if (container) {
      const containerRect = container.getBoundingClientRect();
      const viewportWidth = containerRect.width;
      const viewportHeight = containerRect.height;

      // Calculer la position et la taille du viewport sur la minimap
      // Utiliser le scroll du conteneur pour déterminer la zone visible
      const scrollLeft = container.scrollLeft;
      const scrollTop = container.scrollTop;

      // Convertir la position du scroll en position dans le jardin
      const scrollXInMeters = scrollLeft / (SCALE * zoom);
      const scrollYInMeters = scrollTop / (SCALE * zoom);

      const viewportX = scrollXInMeters * SCALE * minimapScale;
      const viewportY = scrollYInMeters * SCALE * minimapScale;
      const viewportW = (viewportWidth / (SCALE * zoom)) * minimapScale;
      const viewportH = (viewportHeight / (SCALE * zoom)) * minimapScale;

      // Limiter le viewport aux limites du jardin
      const clampedX = Math.max(
        0,
        Math.min(viewportX, minimapCanvas.width - viewportW)
      );
      const clampedY = Math.max(
        0,
        Math.min(viewportY, minimapCanvas.height - viewportH)
      );
      const clampedW = Math.min(viewportW, minimapCanvas.width - clampedX);
      const clampedH = Math.min(viewportH, minimapCanvas.height - clampedY);

      // Dessiner une ombre pour le rectangle du viewport (pour plus de visibilité)
      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      // Fond semi-transparent pour le viewport (plus opaque pour plus de visibilité)
      ctx.fillStyle = "rgba(59, 130, 246, 0.3)";
      ctx.fillRect(clampedX, clampedY, clampedW, clampedH);

      // Réinitialiser l'ombre
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      // Bordure épaisse et visible pour le viewport
      ctx.strokeStyle = "#2563eb"; // Bleu plus foncé
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.strokeRect(clampedX, clampedY, clampedW, clampedH);

      // Bordure intérieure blanche pour plus de contraste
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(clampedX + 1, clampedY + 1, clampedW - 2, clampedH - 2);
    }

    // Bordure du jardin
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, minimapCanvas.width, minimapCanvas.height);
  }, [width, height, plants, zoom]);

  // Redessiner quand les données changent
  useEffect(() => {
    draw();
    drawMinimap();
  }, [draw, drawMinimap]);

  // Gérer le clic sur la minimap pour naviguer
  const handleMinimapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const minimapCanvas = minimapRef.current;
    const container = containerRef.current;
    if (!minimapCanvas || !container) return;

    const rect = minimapCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const minimapSize = 200;
    const minimapScale = Math.min(
      minimapSize / (width * SCALE),
      minimapSize / (height * SCALE)
    );

    // Convertir la position du clic en position du jardin
    const gardenX = x / (SCALE * minimapScale);
    const gardenY = y / (SCALE * minimapScale);

    // Calculer le scroll pour centrer cette position dans le viewport
    const containerRect = container.getBoundingClientRect();
    const viewportWidth = containerRect.width;
    const viewportHeight = containerRect.height;

    // Position en pixels du canvas
    const targetXPx = gardenX * SCALE * zoom;
    const targetYPx = gardenY * SCALE * zoom;

    // Centrer cette position dans le viewport
    const scrollX = targetXPx - viewportWidth / 2;
    const scrollY = targetYPx - viewportHeight / 2;

    // Appliquer le scroll
    container.scrollTo({
      left: Math.max(
        0,
        Math.min(scrollX, container.scrollWidth - viewportWidth)
      ),
      top: Math.max(
        0,
        Math.min(scrollY, container.scrollHeight - viewportHeight)
      ),
      behavior: "smooth",
    });
  };

  return (
    <div className="w-full px-4 py-4">
      <div className="relative mx-auto w-full max-w-full overflow-hidden rounded-lg border border-gray-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-black dark:text-white">
            Vue 2D du jardin
          </h3>
          <div className="flex items-center gap-2">
            {editable && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Cliquez et glissez pour déplacer les plantes
              </p>
            )}
            {/* Contrôles de zoom */}
            <div className="flex items-center gap-1 rounded-md border border-gray-300 bg-gray-50 dark:border-zinc-600 dark:bg-zinc-700">
              <button
                onClick={handleZoomOut}
                className="px-2 py-1 text-sm font-semibold text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-zinc-600"
                title="Zoom arrière"
              >
                −
              </button>
              <span className="px-2 py-1 text-xs text-gray-600 dark:text-gray-400">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={handleZoomIn}
                className="px-2 py-1 text-sm font-semibold text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-zinc-600"
                title="Zoom avant"
              >
                +
              </button>
              <button
                onClick={handleResetZoom}
                className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-zinc-600"
                title="Réinitialiser le zoom"
              >
                ⟲
              </button>
            </div>
          </div>
        </div>
        <div className="flex gap-4">
          <div
            ref={containerRef}
            className="relative flex-1 overflow-auto border border-gray-200 dark:border-zinc-600"
            style={{ maxHeight: "600px" }}
          >
            {/* Overlay de chargement */}
            {isMoving && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-black bg-opacity-20 backdrop-blur-sm">
                <div className="rounded-lg bg-white px-4 py-3 shadow-lg dark:bg-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Déplacement en cours...
                    </span>
                  </div>
                </div>
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={handleCanvasClick}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={() => {
                // Réinitialiser le drag si la souris quitte le canvas
                if (draggedPlant !== null) {
                  setDraggedPlant(null);
                  setDragOffset(null);
                  setDragPosition(null);
                }
                setHoveredPlant(null);
                setTooltipPosition(null);
                draw();
              }}
              onContextMenu={(e) => e.preventDefault()} // Empêcher le menu contextuel
              className={`border border-gray-200 dark:border-zinc-600 ${
                editable ? "cursor-pointer" : "cursor-default"
              }`}
              style={{
                display: "block",
              }}
            />
          </div>
          {/* Minimap */}
          <div className="flex flex-col gap-2">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Minimap
            </div>
            <div
              ref={minimapContainerRef}
              className="relative border border-gray-300 bg-white dark:border-zinc-600 dark:bg-zinc-700"
            >
              <canvas
                ref={minimapRef}
                onClick={handleMinimapClick}
                className="cursor-pointer"
                style={{ display: "block" }}
              />
            </div>
          </div>
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div>
              Échelle: 1m = {Math.round(SCALE * zoom)}px | Dimensions: {width}m
              × {height}m
            </div>
            <div>Shift + Clic pour déplacer</div>
          </div>
          {/* Légende des statuts */}
          <div className="flex flex-wrap items-center gap-4 rounded-md bg-gray-50 px-3 py-2 dark:bg-zinc-700">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Légende:
            </span>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-green-600 bg-green-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Normal
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-blue-600 bg-blue-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Croissance
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-orange-600 bg-orange-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Récolte
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-red-600 bg-red-500"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">
                Malade/Mort
              </span>
            </div>
          </div>
        </div>

        {/* Tooltip pour afficher les informations de la plante */}
        {hoveredPlant && tooltipPosition && (
          <div
            className="fixed z-50 rounded-lg bg-gray-900 px-3 py-2 text-sm text-white shadow-lg dark:bg-gray-800"
            style={{
              left: `${tooltipPosition.x}px`,
              top: `${tooltipPosition.y}px`,
              transform: "translate(-50%, -100%)",
              pointerEvents: "none",
              maxWidth: "250px",
              marginTop: "-8px",
            }}
          >
            <div className="font-semibold">{hoveredPlant.plant_id.name}</div>
            {hoveredPlant.plant_id.type_id && (
              <div className="text-xs text-gray-300">
                Type: {hoveredPlant.plant_id.type_id.name}
              </div>
            )}
            <div className="text-xs text-gray-300">
              Dimensions:{" "}
              {(() => {
                // PRIORITÉ : Utiliser length et width du garden_plant si définis
                const defaultSize = hoveredPlant.plant_id.width || 1;
                const length =
                  hoveredPlant.length !== null &&
                  hoveredPlant.length !== undefined
                    ? hoveredPlant.length
                    : defaultSize;
                const width =
                  hoveredPlant.width !== null &&
                  hoveredPlant.width !== undefined
                    ? hoveredPlant.width
                    : defaultSize;
                return `${length.toFixed(1)}m × ${width.toFixed(1)}m`;
              })()}
            </div>
            <div className="text-xs text-gray-300">
              Position: ({Math.round(hoveredPlant.pos_x)}m,{" "}
              {Math.round(hoveredPlant.pos_y)}m)
            </div>
            {hoveredPlant.status_id && (
              <div className="text-xs text-gray-300">
                Statut: {hoveredPlant.status_id.name}
              </div>
            )}
            {hoveredPlant.planted_on && (
              <div className="text-xs text-gray-300">
                Planté le:{" "}
                {new Date(hoveredPlant.planted_on).toLocaleDateString("fr-FR")}
              </div>
            )}
            {hoveredPlant.expected_harvest && (
              <div className="text-xs text-gray-300">
                Récolte prévue:{" "}
                {new Date(hoveredPlant.expected_harvest).toLocaleDateString(
                  "fr-FR"
                )}
              </div>
            )}
            {hoveredPlant.notes && (
              <div className="mt-1 text-xs text-gray-300">
                Notes: {hoveredPlant.notes}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
