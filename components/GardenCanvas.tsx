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
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 }); // Position de déplacement
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number } | null>(
    null
  );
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
    const x = clientX - rect.left - pan.x;
    const y = clientY - rect.top - pan.y;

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

    // Appliquer la translation (pan)
    ctx.save();
    ctx.translate(pan.x, pan.y);

    // Dessiner le fond du jardin avec un gradient plus vibrant
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Dessiner la grille (lignes principales tous les 5 mètres)
    const gridStep = 1; // 1 mètre
    const majorGridStep = 5; // 5 mètres pour les lignes principales

    // Lignes principales (plus épaisses et visibles)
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

    // Lignes secondaires (plus fines mais visibles)
    ctx.strokeStyle = "#a7f3d0";
    ctx.lineWidth = 1 / zoom;
    for (let i = 0; i <= width; i += gridStep) {
      if (i % majorGridStep !== 0) {
        const x = metersToPixels(i);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvasHeight);
        ctx.stroke();
      }
    }
    for (let i = 0; i <= height; i += gridStep) {
      if (i % majorGridStep !== 0) {
        const y = metersToPixels(i);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasWidth, y);
        ctx.stroke();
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
      // Si la plante est en cours de déplacement, utiliser la position de drag
      let x, y;
      if (draggedPlant === plant.id && dragPosition) {
        x = dragPosition.x;
        y = dragPosition.y;
      } else {
        x = metersToPixels(plant.pos_x);
        y = metersToPixels(plant.pos_y);
      }

      // Calculer la taille de la plante avec spacing
      const plantWidth = plant.plant_id.width
        ? metersToPixels(plant.plant_id.width)
        : PLANT_SIZE * zoom;
      const plantHeight = plant.plant_id.height
        ? metersToPixels(plant.plant_id.height)
        : PLANT_SIZE * zoom;
      const plantSpacing = plant.plant_id.spacing
        ? metersToPixels(plant.plant_id.spacing)
        : metersToPixels(0.1);

      // Zone totale occupée (plante + spacing de chaque côté)
      const totalWidth = plantWidth + plantSpacing * 2;
      const totalHeight = plantHeight + plantSpacing * 2;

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

      // Dessiner la zone totale occupée (rectangle avec spacing) - plus visible
      ctx.fillStyle = color + "60"; // 60 = 37.5% d'opacité pour plus de transparence
      ctx.fillRect(
        x - totalWidth / 2,
        y - totalHeight / 2,
        totalWidth,
        totalHeight
      );

      // Dessiner la bordure de la zone avec style amélioré
      ctx.strokeStyle = borderColor + "CC"; // Plus opaque
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([]);
      ctx.strokeRect(
        x - totalWidth / 2,
        y - totalHeight / 2,
        totalWidth,
        totalHeight
      );

      // Ombre pour la plante principale
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = 5 / zoom;
      ctx.shadowOffsetX = 2 / zoom;
      ctx.shadowOffsetY = 2 / zoom;

      // Dessiner la zone de la plante elle-même (sans spacing) avec gradient
      const plantGradient = ctx.createLinearGradient(
        x - plantWidth / 2,
        y - plantHeight / 2,
        x + plantWidth / 2,
        y + plantHeight / 2
      );
      plantGradient.addColorStop(0, color);
      plantGradient.addColorStop(1, borderColor);
      ctx.fillStyle = plantGradient;
      ctx.fillRect(
        x - plantWidth / 2,
        y - plantHeight / 2,
        plantWidth,
        plantHeight
      );

      // Bordure de la plante plus épaisse et visible
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2.5 / zoom;
      ctx.setLineDash([]);
      ctx.strokeRect(
        x - plantWidth / 2,
        y - plantHeight / 2,
        plantWidth,
        plantHeight
      );

      // Réinitialiser l'ombre
      ctx.shadowColor = "transparent";

      // Si la plante est sélectionnée ou en cours de déplacement
      if (selectedPlant === plant.id || draggedPlant === plant.id) {
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 4 / zoom;
        ctx.setLineDash([8 / zoom, 4 / zoom]);
        ctx.strokeRect(
          x - totalWidth / 2 - 3 / zoom,
          y - totalHeight / 2 - 3 / zoom,
          totalWidth + 6 / zoom,
          totalHeight + 6 / zoom
        );
        ctx.setLineDash([]);
      }

      // Surbrillance si survolée (plus visible)
      if (hoveredPlant?.id === plant.id) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3 / zoom;
        ctx.setLineDash([6 / zoom, 3 / zoom]);
        ctx.strokeRect(
          x - totalWidth / 2 - 6 / zoom,
          y - totalHeight / 2 - 6 / zoom,
          totalWidth + 12 / zoom,
          totalHeight + 12 / zoom
        );
        ctx.setLineDash([]);
      }

      // Dessiner le nom de la plante (seulement si zoom suffisant)
      if (zoom >= 0.5) {
        const displayName =
          plant.plant_id.name.length > 12
            ? plant.plant_id.name.substring(0, 12) + "..."
            : plant.plant_id.name;

        // Mesurer le texte
        ctx.font = `${Math.max(8, 10 * zoom)}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const textMetrics = ctx.measureText(displayName);
        const textWidth = textMetrics.width;
        const textHeight = Math.max(8, 10 * zoom);

        // Dessiner un fond avec bordure pour le texte (plus visible)
        const padding = 6 / zoom;
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.fillRect(
          x - textWidth / 2 - padding,
          y - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        // Bordure autour du texte
        ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
        ctx.lineWidth = 1 / zoom;
        ctx.strokeRect(
          x - textWidth / 2 - padding,
          y - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        // Dessiner le texte avec ombre pour plus de lisibilité
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 2 / zoom;
        ctx.shadowOffsetX = 1 / zoom;
        ctx.shadowOffsetY = 1 / zoom;
        ctx.fillStyle = "#1f2937";
        ctx.fillText(displayName, x, y);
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
    pan,
    hoveredPlant,
    canvasWidth,
    canvasHeight,
    metersToPixels,
  ]);

  // Obtenir la plante à une position donnée (coordonnées canvas)
  const getPlantAtPosition = (x: number, y: number): GardenPlant | null => {
    for (const plant of plants) {
      const plantX = metersToPixels(plant.pos_x);
      const plantY = metersToPixels(plant.pos_y);
      const plantWidth = plant.plant_id.width
        ? metersToPixels(plant.plant_id.width)
        : PLANT_SIZE * zoom;
      const plantHeight = plant.plant_id.height
        ? metersToPixels(plant.plant_id.height)
        : PLANT_SIZE * zoom;

      const left = plantX - plantWidth / 2;
      const right = plantX + plantWidth / 2;
      const top = plantY - plantHeight / 2;
      const bottom = plantY + plantHeight / 2;

      if (x >= left && x <= right && y >= top && y <= bottom) {
        return plant;
      }
    }
    return null;
  };

  // Gérer le clic sur le canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPanning || draggedPlant !== null) return;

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

    // Si on maintient la barre d'espace ou le clic droit, activer le pan
    if (e.button === 2 || e.shiftKey) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      return;
    }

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
    // Gérer le pan (déplacement)
    if (isPanning && panStart) {
      const deltaX = e.clientX - panStart.x;
      const deltaY = e.clientY - panStart.y;
      setPan({
        x: pan.x + deltaX,
        y: pan.y + deltaY,
      });
      setPanStart({ x: e.clientX, y: e.clientY });
      draw();
      return;
    }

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
            // Position écran = position du canvas dans le viewport + position de la plante + pan + scroll
            // Le canvas a un transform translate avec pan, donc on doit l'ajouter
            const scrollLeft = scrollContainer.scrollLeft;
            const scrollTop = scrollContainer.scrollTop;
            const screenX = canvasRect.left + plantX + pan.x - scrollLeft;
            const screenY = canvasRect.top + plantY + pan.y - scrollTop;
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
          const screenX = canvasRect.left + plantX + pan.x - scrollLeft;
          const screenY = canvasRect.top + plantY + pan.y - scrollTop;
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
    if (isPanning) {
      setIsPanning(false);
      setPanStart(null);
      return;
    }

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

  // Gérer le zoom avec la molette
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    // Ne zoomer que si Ctrl (ou Cmd sur Mac) est pressé
    if (!e.ctrlKey && !e.metaKey) {
      return; // Laisser le scroll normal fonctionner
    }

    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(5, zoom * delta));

    if (newZoom !== zoom) {
      const coords = getCanvasCoordinates(e.clientX, e.clientY);
      if (coords) {
        // Zoom vers le point de la souris
        const zoomFactor = newZoom / zoom;
        const newPanX = pan.x - coords.x * (zoomFactor - 1);
        const newPanY = pan.y - coords.y * (zoomFactor - 1);
        setPan({ x: newPanX, y: newPanY });
      }
      setZoom(newZoom);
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
    setPan({ x: 0, y: 0 });
  };

  // Redessiner quand les données changent
  useEffect(() => {
    draw();
  }, [draw]);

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
        <div
          className="relative overflow-auto border border-gray-200 dark:border-zinc-600"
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
            onWheel={handleWheel}
            onMouseLeave={() => {
              // Réinitialiser le drag si la souris quitte le canvas
              if (draggedPlant !== null) {
                setDraggedPlant(null);
                setDragOffset(null);
                setDragPosition(null);
              }
              if (isPanning) {
                setIsPanning(false);
                setPanStart(null);
              }
              setHoveredPlant(null);
              setTooltipPosition(null);
              draw();
            }}
            onContextMenu={(e) => e.preventDefault()} // Empêcher le menu contextuel
            className={`border border-gray-200 dark:border-zinc-600 ${
              isPanning
                ? "cursor-grabbing"
                : editable
                ? "cursor-pointer"
                : "cursor-default"
            }`}
            style={{
              display: "block",
              transform: `translate(${pan.x}px, ${pan.y}px)`,
            }}
          />
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div>
              Échelle: 1m = {Math.round(SCALE * zoom)}px | Dimensions: {width}m
              × {height}m
            </div>
            <div>Ctrl + Molette pour zoomer | Shift + Clic pour déplacer</div>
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
