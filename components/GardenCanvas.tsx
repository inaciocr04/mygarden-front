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
  spacing?: number | null;
  height?: number | null;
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
  const [zoom, setZoom] = useState<number>(1); // Niveau de zoom (1 = 100%)
  const [hoveredPlant, setHoveredPlant] = useState<GardenPlant | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [panStartScroll, setPanStartScroll] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [holdingButton, setHoldingButton] = useState<{
    plant: GardenPlant;
    timer: NodeJS.Timeout | null;
  } | null>(null);
  const [draggingPlant, setDraggingPlant] = useState<{
    plant: GardenPlant;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [hasCollision, setHasCollision] = useState(false);

  // Mobile : pan (avec seuil pour laisser le tap déclencher le clic) + pinch + déplacement plante (édition)
  const PAN_THRESHOLD_PX = 10;
  const touchRef = useRef<{
    type: "pan";
    scrollLeft: number;
    scrollTop: number;
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
    committed: boolean;
  } | {
    type: "pinch";
    distance: number;
    zoom: number;
  } | {
    type: "plantDrag";
    plant: GardenPlant;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const plantDragCurrentRef = useRef<{ id: number; pos_x: number; pos_y: number } | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const fitZoomRef = useRef(1);
  const initialFitDoneRef = useRef(false);

  const baseCanvasWidth = width * SCALE;
  const baseCanvasHeight = height * SCALE;
  const canvasWidth = baseCanvasWidth * zoom;
  const canvasHeight = baseCanvasHeight * zoom;

  // Convertir les coordonnées réelles (mètres) en coordonnées canvas (pixels avec zoom)
  const metersToPixels = useCallback(
    (meters: number) => meters * SCALE * zoom,
    [zoom]
  );

  // Fonction helper pour calculer les coordonnées de dessin d'une plante (utilisée partout)
  const getPlantDrawingCoordinates = useCallback(
    (plant: GardenPlant) => {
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

      const plantLengthPx = metersToPixels(plantLength);
      const plantWidthPx = metersToPixels(plantWidth);
      // Utiliser spacing de garden_plants, sinon celui de plant_id, sinon valeur par défaut
      const plantSpacing = plant.spacing !== null && plant.spacing !== undefined
        ? metersToPixels(plant.spacing)
        : (plant.plant_id.spacing
          ? metersToPixels(plant.plant_id.spacing)
          : metersToPixels(0.1));

      // Zone totale occupée (plante + spacing)
      const totalLength = plantLengthPx + plantSpacing * 2;
      const totalWidth = plantWidthPx + plantSpacing * 2;

      // Aligner les plantes sur la grille
      const gridStep = 1;
      const plantCenterX = plant.pos_x;
      const plantCenterY = plant.pos_y;

      const topLeftX =
        Math.floor((plantCenterX - plantLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((plantCenterY - plantWidth / 2) / gridStep) * gridStep;

      const plantX = metersToPixels(topLeftX);
      const plantY = metersToPixels(topLeftY);

      return {
        plantX,
        plantY,
        plantLengthPx,
        plantWidthPx,
        plantSpacing,
        totalLength,
        totalWidth,
        plantLength,
        plantWidth,
      };
    },
    [metersToPixels]
  );

  // Vérifier si une plante à une position donnée chevauche une autre plante ou sort du jardin
  const checkCollision = useCallback(
    (movingPlantId: number, newPosX: number, newPosY: number): boolean => {
      // Trouver la plante qu'on déplace
      const movingPlant = plants.find((p) => p.id === movingPlantId);
      if (!movingPlant) return false;

      // Calculer les dimensions de la plante qu'on déplace
      const defaultSize = movingPlant.plant_id.width
        ? movingPlant.plant_id.width
        : PLANT_SIZE / SCALE;
      const movingLength =
        movingPlant.length !== null && movingPlant.length !== undefined
          ? movingPlant.length
          : defaultSize;
      const movingWidth =
        movingPlant.width !== null && movingPlant.width !== undefined
          ? movingPlant.width
          : defaultSize;
      const movingSpacing =
        movingPlant.spacing !== null && movingPlant.spacing !== undefined
          ? movingPlant.spacing
          : movingPlant.plant_id.spacing || 0.1;

      // Zone totale de la plante qu'on déplace (avec spacing)
      const movingLeft = newPosX - movingLength / 2 - movingSpacing;
      const movingRight = newPosX + movingLength / 2 + movingSpacing;
      const movingTop = newPosY - movingWidth / 2 - movingSpacing;
      const movingBottom = newPosY + movingWidth / 2 + movingSpacing;

      // Vérifier les collisions avec les bords du jardin (incluant le spacing)
      if (movingLeft < 0 || movingRight > width || movingTop < 0 || movingBottom > height) {
        return true;
      }

      // Vérifier la collision avec chaque autre plante
      for (const otherPlant of plants) {
        if (otherPlant.id === movingPlantId) continue;

        const otherDefaultSize = otherPlant.plant_id.width
          ? otherPlant.plant_id.width
          : PLANT_SIZE / SCALE;
        const otherLength =
          otherPlant.length !== null && otherPlant.length !== undefined
            ? otherPlant.length
            : otherDefaultSize;
        const otherWidth =
          otherPlant.width !== null && otherPlant.width !== undefined
            ? otherPlant.width
            : otherDefaultSize;
        const otherSpacing =
          otherPlant.spacing !== null && otherPlant.spacing !== undefined
            ? otherPlant.spacing
            : otherPlant.plant_id.spacing || 0.1;

        // Zone totale de l'autre plante (avec spacing)
        const otherLeft = otherPlant.pos_x - otherLength / 2 - otherSpacing;
        const otherRight = otherPlant.pos_x + otherLength / 2 + otherSpacing;
        const otherTop = otherPlant.pos_y - otherWidth / 2 - otherSpacing;
        const otherBottom = otherPlant.pos_y + otherWidth / 2 + otherSpacing;

        // Vérifier le chevauchement (AABB collision)
        const collides =
          movingLeft < otherRight &&
          movingRight > otherLeft &&
          movingTop < otherBottom &&
          movingBottom > otherTop;

        if (collides) return true;
      }

      return false;
    },
    [plants, width, height]
  );

  // Convertir les coordonnées de la souris en coordonnées canvas
  const getCanvasCoordinates = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  // Dessiner le jardin et les plantes
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Effacer le canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    // Dessiner le fond du jardin avec un gradient
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    gradient.addColorStop(0, "#f0fdf4");
    gradient.addColorStop(0.5, "#dcfce7");
    gradient.addColorStop(1, "#bbf7d0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Épaisseur de trait plafonnée pour ne pas devenir énorme en dézoomant
    const lw = (base: number, max: number) => Math.min(base / zoom, max);

    // Dessiner la grille
    const gridStep = 1; // 1 mètre
    const majorGridStep = 5; // 5 mètres pour les lignes principales

    // Lignes secondaires (plus fines)
    ctx.strokeStyle = "#c8f5d0";
    ctx.lineWidth = lw(0.5, 1.5);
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

    // Lignes principales (plus épaisses)
    ctx.strokeStyle = "#86efac";
    ctx.lineWidth = lw(2, 3);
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

    // Points d'intersection
    ctx.fillStyle = "#86efac";
    const dotRadius = Math.min(1.5 / zoom, 3);
    for (let i = 0; i <= width; i += gridStep) {
      for (let j = 0; j <= height; j += gridStep) {
        const x = metersToPixels(i);
        const y = metersToPixels(j);
        ctx.beginPath();
        ctx.arc(x, y, dotRadius, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Bordures du jardin
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = Math.min(6 / zoom, 12);
    ctx.shadowOffsetX = Math.min(3 / zoom, 4);
    ctx.shadowOffsetY = Math.min(3 / zoom, 4);
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = lw(5, 8);
    ctx.strokeRect(0, 0, canvasWidth, canvasHeight);
    ctx.shadowColor = "transparent";

    // Dessiner les plantes
    plants.forEach((plant) => {
      // Si cette plante est en cours de déplacement, utiliser sa position temporaire
      const plantToDraw =
        draggingPlant && draggingPlant.plant.id === plant.id
          ? draggingPlant.plant
          : plant;

      // Utiliser la fonction helper pour calculer les coordonnées (même calcul partout)
      const {
        plantX,
        plantY,
        plantLengthPx,
        plantWidthPx,
        plantSpacing,
        totalLength,
        totalWidth,
        plantLength,
        plantWidth,
      } = getPlantDrawingCoordinates(plantToDraw);

      // Calculer le pourcentage de maturation
      let maturityPercent = 0;
      if (plant.planted_on && plant.expected_harvest) {
        const plantedDate = new Date(plant.planted_on).getTime();
        const harvestDate = new Date(plant.expected_harvest).getTime();
        const currentDate = new Date().getTime();

        if (harvestDate > plantedDate) {
          const totalDuration = harvestDate - plantedDate;
          const elapsed = currentDate - plantedDate;
          maturityPercent = Math.max(
            0,
            Math.min(100, (elapsed / totalDuration) * 100)
          );
        }
      }

      // Couleur selon le statut (priorité aux statuts spéciaux)
      let color = "#8EC070"; // Vert par défaut (--active)
      let borderColor = "#2E7D32"; // --leaf-dark

      if (plant.status_id) {
        const statusName = plant.status_id.name.toLowerCase();
        if (statusName.includes("malade") || statusName.includes("mort")) {
          // Priorité absolue : malade/mort = rouge
          color = "#F46C5E"; // Rouge (--alert)
          borderColor = "#F46C5E";
        } else if (statusName.includes("récolte")) {
          // Priorité absolue : récolte = marron
          color = "#965929"; // Marron (--warning)
          borderColor = "#965929";
        } else {
          // Pour les autres statuts, utiliser la maturation
          if (maturityPercent > 0) {
            if (maturityPercent < 25) {
              // 0-25% : Vert très clair (jeune)
              color = "#C8E6C8";
              borderColor = "#A8D5A8";
            } else if (maturityPercent < 50) {
              // 25-50% : Vert clair
              color = "#A8D5A8";
              borderColor = "#8EC070";
            } else if (maturityPercent < 75) {
              // 50-75% : Vert moyen
              color = "#8EC070"; // --active
              borderColor = "#2E7D32"; // --leaf-dark
            } else {
              // 75-100% : Vert foncé vers marron
              color = "#2E7D32"; // --leaf-dark
              borderColor = "#965929"; // --warning
            }
          }
        }
      } else {
        // Pas de statut spécial : utiliser uniquement la maturation
        if (maturityPercent > 0) {
          if (maturityPercent < 25) {
            // 0-25% : Vert très clair (jeune)
            color = "#C8E6C8";
            borderColor = "#A8D5A8";
          } else if (maturityPercent < 50) {
            // 25-50% : Vert clair
            color = "#A8D5A8";
            borderColor = "#8EC070";
          } else if (maturityPercent < 75) {
            // 50-75% : Vert moyen
            color = "#8EC070"; // --active
            borderColor = "#2E7D32"; // --leaf-dark
          } else {
            // 75-100% : Vert foncé vers marron
            color = "#2E7D32"; // --leaf-dark
            borderColor = "#965929"; // --warning
          }
        }
      }

      // Dessiner la zone totale occupée
      ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
      ctx.shadowBlur = Math.min(3 / zoom, 6);
      ctx.shadowOffsetX = Math.min(2 / zoom, 3);
      ctx.shadowOffsetY = Math.min(2 / zoom, 3);
      ctx.fillStyle = color + "60";
      ctx.fillRect(
        plantX - plantSpacing,
        plantY - plantSpacing,
        totalLength,
        totalWidth
      );

      // Bordure de la zone
      ctx.strokeStyle = borderColor + "CC";
      ctx.lineWidth = lw(1.5, 2.5);
      ctx.setLineDash([]);
      ctx.strokeRect(
        plantX - plantSpacing,
        plantY - plantSpacing,
        totalLength,
        totalWidth
      );

      // Ombre pour la plante principale
      ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
      ctx.shadowBlur = Math.min(5 / zoom, 8);
      ctx.shadowOffsetX = Math.min(2 / zoom, 3);
      ctx.shadowOffsetY = Math.min(2 / zoom, 3);

      // Dessiner la plante avec une couleur unique selon la maturation (pas de dégradé)
      ctx.fillStyle = color;
      ctx.fillRect(plantX, plantY, plantLengthPx, plantWidthPx);

      // Bordure de la plante
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = lw(2.5, 4);
      ctx.setLineDash([]);
      ctx.strokeRect(plantX, plantY, plantLengthPx, plantWidthPx);

      ctx.shadowColor = "transparent";

      // Si la plante est en cours de déplacement, la rendre semi-transparente
      if (draggingPlant && draggingPlant.plant.id === plant.id) {
        ctx.globalAlpha = 0.7;
      }

      // Si la plante est sélectionnée
      if (
        selectedPlant === plant.id ||
        (draggingPlant && draggingPlant.plant.id === plant.id)
      ) {
        // Rouge si collision, bleu sinon
        const isColliding = draggingPlant && draggingPlant.plant.id === plant.id && hasCollision;
        ctx.strokeStyle = isColliding ? "#ef4444" : "#3b82f6";
        ctx.lineWidth = lw(4, 5);
        const dash = Math.min(8 / zoom, 12);
        ctx.setLineDash([dash, dash / 2]);
        const selPad = Math.min(3 / zoom, 5);
        ctx.strokeRect(
          plantX - plantSpacing - selPad,
          plantY - plantSpacing - selPad,
          totalLength + selPad * 2,
          totalWidth + selPad * 2
        );
        ctx.setLineDash([]);

        // Afficher un message d'erreur si collision
        if (isColliding) {
          ctx.globalAlpha = 1;
          const fontSize = Math.max(10, Math.min(14 / zoom, 16));
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillStyle = "#ef4444";
          ctx.textAlign = "center";
          ctx.fillText(
            "⚠ Collision",
            plantX + plantLengthPx / 2,
            plantY - plantSpacing - 8
          );
        }
      }

      // Dessiner le nom de la plante (toujours, avec taille adaptée au zoom)
      if (zoom >= 0.15) {
        const maxLen = zoom < 0.4 ? 6 : zoom < 0.7 ? 10 : 12;
        const displayName =
          plant.plant_id.name.length > maxLen
            ? plant.plant_id.name.substring(0, maxLen) + "…"
            : plant.plant_id.name;

        const showDims = zoom >= 0.4;
        const dimensionsText = showDims
          ? `${plantLength.toFixed(1)}m × ${plantWidth.toFixed(1)}m`
          : "";

        const fontSize = Math.max(6, Math.min(14, 10 * zoom));
        ctx.font = `${fontSize}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const nameMetrics = ctx.measureText(displayName);
        let textWidth = nameMetrics.width;
        let lineHeight = fontSize * 1.2;
        let textHeight = fontSize + (showDims ? lineHeight : 0);

        if (showDims) {
          ctx.font = `${Math.max(5, Math.min(10, 8 * zoom))}px Arial`;
          const dimMetrics = ctx.measureText(dimensionsText);
          textWidth = Math.max(textWidth, dimMetrics.width);
          textHeight = fontSize + lineHeight;
        }

        const textX = plantX + plantLengthPx / 2;
        const textY = plantY + plantWidthPx / 2;

        const padding = Math.min(6 / zoom, 8);
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.fillRect(
          textX - textWidth / 2 - padding,
          textY - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
        ctx.lineWidth = Math.min(1 / zoom, 1.5);
        ctx.strokeRect(
          textX - textWidth / 2 - padding,
          textY - textHeight / 2 - padding / 2,
          textWidth + padding * 2,
          textHeight + padding
        );

        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = Math.min(2 / zoom, 3);
        ctx.shadowOffsetX = Math.min(1 / zoom, 1.5);
        ctx.shadowOffsetY = Math.min(1 / zoom, 1.5);
        ctx.font = `${fontSize}px Arial`;
        ctx.fillStyle = "#1f2937";
        ctx.fillText(displayName, textX, textY - (showDims ? lineHeight / 2 : 0));

        if (showDims) {
          ctx.font = `${Math.max(5, Math.min(10, 8 * zoom))}px Arial`;
          ctx.fillStyle = "#4b5563";
          ctx.fillText(dimensionsText, textX, textY + lineHeight / 2);
        }

        ctx.shadowColor = "transparent";
      }

      // Dessiner le bouton "+" APRÈS tout le reste pour qu'il soit au-dessus
      // Positionné à l'extérieur du coin supérieur droit du carré vert foncé (la plante)
      const buttonSize = Math.max(20, 24 * zoom);
      const buttonX = plantX + plantLengthPx + buttonSize / 2;
      const buttonY = plantY - buttonSize / 2;
      const buttonRadius = buttonSize / 2;

      // Ombre du bouton pour le rendre plus visible
      ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
      ctx.shadowBlur = Math.min(4 / zoom, 6);
      ctx.shadowOffsetX = Math.min(2 / zoom, 3);
      ctx.shadowOffsetY = Math.min(2 / zoom, 3);

      // Fond du bouton (blanc opaque)
      ctx.fillStyle = "rgba(255, 255, 255, 1)";
      ctx.beginPath();
      ctx.arc(buttonX, buttonY, buttonRadius, 0, 2 * Math.PI);
      ctx.fill();

      // Bordure du bouton (plus épaisse)
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = lw(3, 4);
      ctx.stroke();

      ctx.shadowColor = "transparent";

      // Dessiner le "+" (plus épais)
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = lw(3, 4);
      ctx.lineCap = "round";
      const plusSize = buttonSize * 0.5;
      // Ligne horizontale
      ctx.beginPath();
      ctx.moveTo(buttonX - plusSize / 2, buttonY);
      ctx.lineTo(buttonX + plusSize / 2, buttonY);
      ctx.stroke();
      // Ligne verticale
      ctx.beginPath();
      ctx.moveTo(buttonX, buttonY - plusSize / 2);
      ctx.lineTo(buttonX, buttonY + plusSize / 2);
      ctx.stroke();
    });

    ctx.restore();
  }, [
    plants,
    selectedPlant,
    draggingPlant,
    hasCollision,
    width,
    height,
    zoom,
    canvasWidth,
    canvasHeight,
    metersToPixels,
    getPlantDrawingCoordinates,
  ]);

  // Obtenir la plante dont le bouton "+" est cliqué à une position donnée
  const getPlantButtonAtPosition = useCallback(
    (x: number, y: number): GardenPlant | null => {
      for (const plant of plants) {
        // Utiliser la même fonction helper que le dessin
        const { plantX, plantY, plantLengthPx } =
          getPlantDrawingCoordinates(plant);

        // Calculer la position du bouton "+" (extérieur du coin supérieur droit du carré vert foncé) - EXACTEMENT comme dans le dessin
        const buttonSize = Math.max(20, 24 * zoom);
        const buttonX = plantX + plantLengthPx + buttonSize / 2;
        const buttonY = plantY - buttonSize / 2;
        const buttonRadius = buttonSize / 2;

        // Les coordonnées x et y sont en coordonnées canvas (clientX - rect.left)
        // Les coordonnées buttonX et buttonY sont aussi en coordonnées canvas
        // Donc la distance est calculée directement dans le même repère
        const distance = Math.sqrt(
          Math.pow(x - buttonX, 2) + Math.pow(y - buttonY, 2)
        );

        // Utiliser la distance calculée avec les coordonnées absolues
        // (x, y) et (buttonX, buttonY) sont tous les deux en coordonnées canvas absolues
        // Augmenter légèrement le rayon pour faciliter le clic (mais de manière prévisible)
        const hitRadius = buttonRadius * 1.15;
        if (distance <= hitRadius) {
          return plant;
        }
      }

      return null;
    },
    [plants, getPlantDrawingCoordinates, zoom]
  );

  // Obtenir la plante à une position donnée (utilise exactement les mêmes calculs que le dessin)
  const getPlantAtPosition = useCallback(
    (x: number, y: number): GardenPlant | null => {
      for (const plant of plants) {
        // Utiliser la même fonction helper que le dessin
        const { plantX, plantY, plantLengthPx, plantWidthPx } =
          getPlantDrawingCoordinates(plant);

        // Zone de la plante uniquement (sans spacing)
        // La plante est dessinée avec fillRect(plantX, plantY, plantLengthPx, plantWidthPx)
        // IMPORTANT: fillRect dessine de (x, y) à (x + width, y + height) mais le point (x + width, y + height) est EXCLU
        const zoneLeft = plantX;
        const zoneRight = plantX + plantLengthPx;
        const zoneTop = plantY;
        const zoneBottom = plantY + plantWidthPx;

        // Vérifier si le point est dans la zone de la plante (sans spacing)
        // Pour un rectangle canvas, le point (x + width, y + height) est exclu, donc on utilise <
        const isInZone =
          x >= zoneLeft && x < zoneRight && y >= zoneTop && y < zoneBottom;

        if (isInZone) {
          return plant;
        }
      }
      return null;
    },
    [plants, getPlantDrawingCoordinates]
  );

  // Gérer le début du pan (Shift+clic maintenu)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const target = e.target as HTMLElement;
    const mainCanvas = canvasRef.current;

    if (target !== mainCanvas) {
      return;
    }

    // Si Shift est pressé, commencer le pan
    if (e.shiftKey) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      const container = containerRef.current;
      if (container) {
        setPanStartScroll({ x: container.scrollLeft, y: container.scrollTop });
      }
      return;
    }

    // Clic normal : vérifier si on clique sur le bouton "+" d'une plante
    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    if (!coords) {
      return;
    }

    // Toujours vérifier le bouton en premier
    const plantWithButton = getPlantButtonAtPosition(coords.x, coords.y);

    if (plantWithButton) {
      // Empêcher la propagation pour éviter que le clic sur la plante soit aussi détecté
      e.preventDefault();
      e.stopPropagation();

      // Afficher les détails immédiatement pendant le maintien
      setHoveredPlant(plantWithButton);
      setTooltipPosition({ x: e.clientX, y: e.clientY });
      setSelectedPlant(plantWithButton.id);
      if (onPlantClick) {
        onPlantClick(plantWithButton);
      }

      // Stocker l'état du maintien (sans timer, juste pour savoir qu'on maintient)
      setHoldingButton({ plant: plantWithButton, timer: null });
      return;
    }

    // Sinon, vérifier si on clique sur une plante (sélection ou drag)
    const plant = getPlantAtPosition(coords.x, coords.y);
    if (plant) {
      setSelectedPlant(plant.id);
      if (onPlantClick) {
        onPlantClick(plant);
      }
      // Sur mobile : un seul tap affiche les détails (pas de long-press possible)
      if (isMobile) {
        setHoveredPlant(plant);
        setTooltipPosition({ x: e.clientX, y: e.clientY });
      } else {
        setHoveredPlant(null);
        setTooltipPosition(null);
      }

      // Si editable est activé, commencer le drag
      if (editable && onPlantMove) {
        const plantCenterX = plant.pos_x;
        const plantCenterY = plant.pos_y;

        // Convertir les coordonnées canvas en mètres
        const pixelsToMeters = (pixels: number) => pixels / SCALE / zoom;
        const plantCenterXPx = metersToPixels(plantCenterX);
        const plantCenterYPx = metersToPixels(plantCenterY);

        // Calculer l'offset entre le clic et le centre de la plante
        const offsetX = pixelsToMeters(coords.x - plantCenterXPx);
        const offsetY = pixelsToMeters(coords.y - plantCenterYPx);

        setDraggingPlant({
          plant,
          startX: coords.x,
          startY: coords.y,
          offsetX,
          offsetY,
        });
      }
    } else {
      setSelectedPlant(null);
      setHoveredPlant(null);
      setTooltipPosition(null);
    }
  };

  // Gérer le mouvement de la souris
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const mainCanvas = canvasRef.current;
    const container = containerRef.current;

    if (!mainCanvas || !container) return;

    // Si on est en train de déplacer une plante
    if (draggingPlant) {
      const coords = getCanvasCoordinates(e.clientX, e.clientY);
      if (!coords) return;

      // Convertir les coordonnées canvas en mètres
      const pixelsToMeters = (pixels: number) => pixels / SCALE / zoom;
      const newCenterX = pixelsToMeters(coords.x) - draggingPlant.offsetX;
      const newCenterY = pixelsToMeters(coords.y) - draggingPlant.offsetY;

      // Aligner sur la grille (snap tous les mètres)
      const gridStep = 1;
      const snappedX = Math.round(newCenterX / gridStep) * gridStep;
      const snappedY = Math.round(newCenterY / gridStep) * gridStep;

      // Vérifier les limites du jardin (avec spacing)
      const plantLength =
        draggingPlant.plant.length ??
        (draggingPlant.plant.plant_id.width
          ? draggingPlant.plant.plant_id.width
          : 1);
      const plantWidth =
        draggingPlant.plant.width ??
        (draggingPlant.plant.plant_id.width
          ? draggingPlant.plant.plant_id.width
          : 1);
      const plantSpacing =
        draggingPlant.plant.spacing ??
        (draggingPlant.plant.plant_id.spacing ?? 0.1);

      const minX = plantLength / 2 + plantSpacing;
      const maxX = width - plantLength / 2 - plantSpacing;
      const minY = plantWidth / 2 + plantSpacing;
      const maxY = height - plantWidth / 2 - plantSpacing;

      const clampedX = Math.max(minX, Math.min(maxX, snappedX));
      const clampedY = Math.max(minY, Math.min(maxY, snappedY));

      // Vérifier les collisions
      const collides = checkCollision(draggingPlant.plant.id, clampedX, clampedY);
      setHasCollision(collides);

      // Mettre à jour la position de la plante en temps réel
      setDraggingPlant({
        ...draggingPlant,
        plant: {
          ...draggingPlant.plant,
          pos_x: clampedX,
          pos_y: clampedY,
        },
      });
      return;
    }

    // Si on est en train de faire un pan, ne rien faire ici
    // (le pan est géré par les événements globaux)
    if (isPanning) {
      return;
    }

    // Gérer le hover pour le tooltip (seulement si pas en train de panner)
    if (e.shiftKey) {
      // Si Shift est pressé mais qu'on ne panne pas encore, ne pas gérer le hover
      return;
    }

    const coords = getCanvasCoordinates(e.clientX, e.clientY);
    if (!coords) {
      return;
    }

    // Détecter si on survole le bouton "+" d'une plante pour changer le curseur
    const plantWithButton = getPlantButtonAtPosition(coords.x, coords.y);

    // Si on maintient un bouton mais qu'on n'est plus dessus, masquer les détails
    if (
      holdingButton &&
      (!plantWithButton || plantWithButton.id !== holdingButton.plant.id)
    ) {
      if (holdingButton.timer) {
        clearTimeout(holdingButton.timer);
      }
      setHoldingButton(null);
      setHoveredPlant(null);
      setTooltipPosition(null);
    }

    // Si on maintient un bouton, mettre à jour la position du tooltip
    if (
      holdingButton &&
      plantWithButton &&
      plantWithButton.id === holdingButton.plant.id
    ) {
      setTooltipPosition({ x: e.clientX, y: e.clientY });
    }

    // Changer le curseur si on survole un bouton "+" ou une plante (si editable)
    const canvas = canvasRef.current;
    if (canvas) {
      if (plantWithButton) {
        canvas.style.cursor = "pointer";
      } else if (editable) {
        const plantAtPos = getPlantAtPosition(coords.x, coords.y);
        canvas.style.cursor = plantAtPos ? "move" : "default";
      } else {
        canvas.style.cursor = "default";
      }
    }
  };

  // Gérer la fin du pan
  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      setPanStart(null);
      setPanStartScroll(null);
    }

    // Si on relâche le bouton, masquer les détails immédiatement
    if (holdingButton) {
      if (holdingButton.timer) {
        clearTimeout(holdingButton.timer);
      }
      setHoldingButton(null);
      // Masquer les détails quand on relâche
      setHoveredPlant(null);
      setTooltipPosition(null);
    }

    // Si on termine le drag d'une plante, sauvegarder la nouvelle position
    if (draggingPlant && onPlantMove) {
      const finalPlant = draggingPlant.plant;
      // Ne pas sauvegarder si collision
      if (!hasCollision) {
        onPlantMove(finalPlant.id, finalPlant.pos_x, finalPlant.pos_y);
      }
      setDraggingPlant(null);
      setHasCollision(false);
    }
  };

  // Nettoyer le timer si le composant est démonté ou si holdingButton change
  useEffect(() => {
    return () => {
      if (holdingButton && holdingButton.timer) {
        clearTimeout(holdingButton.timer);
      }
    };
  }, [holdingButton]);

  // Fonctions de contrôle du zoom
  const getMaxZoom = useCallback(() => {
    if (!isMobile || !containerRef.current) return 5;
    // Sur mobile, limiter le zoom pour que le jardin ne dépasse pas la largeur
    const containerWidth = containerRef.current.clientWidth - 16;
    return Math.max(fitZoomRef.current, containerWidth / (width * SCALE));
  }, [isMobile, width]);

  const handleZoomIn = () => {
    const maxZoom = getMaxZoom();
    const newZoom = Math.min(maxZoom, zoom * 1.2);
    setZoom(newZoom);
  };

  const handleZoomOut = () => {
    const minZoom = isMobile ? fitZoomRef.current * 0.5 : 0.1;
    const newZoom = Math.max(minZoom, zoom * 0.8);
    setZoom(newZoom);
  };

  const handleResetZoom = () => {
    setZoom(1);
    if (containerRef.current) {
      containerRef.current.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    }
  };

  const handleFitToView = () => {
    const fit = fitZoomRef.current;
    if (fit > 0) {
      setZoom(fit);
      containerRef.current?.scrollTo({ left: 0, top: 0, behavior: "smooth" });
    }
  };

  // Mobile : fit au chargement pour que le jardin rentre dans l'écran
  useEffect(() => {
    const el = containerRef.current;
    if (!el || width <= 0 || height <= 0) return;
    const update = () => {
      const containerWidth = el.clientWidth;
      if (containerWidth <= 0) return;
      const mobile = containerWidth < 768;
      setIsMobile(mobile);
      
      if (mobile) {
        // Sur mobile : le jardin doit rentrer en largeur (pas de scroll horizontal)
        // On prend la largeur du conteneur moins un peu de padding
        const availableWidth = containerWidth - 16; // 8px padding de chaque côté
        const fitWidth = availableWidth / (width * SCALE);
        // Limiter entre 0.1 (très grand jardin) et 1 (petit jardin)
        fitZoomRef.current = Math.max(0.1, Math.min(1, fitWidth));
        
        if (!initialFitDoneRef.current) {
          initialFitDoneRef.current = true;
          setZoom(fitZoomRef.current);
        }
      } else {
        // Desktop : comportement normal avec scroll si nécessaire
        const h = el.clientHeight || 500;
        const fit = Math.min(containerWidth / (width * SCALE), h / (height * SCALE), 1.2);
        fitZoomRef.current = Math.max(0.2, Math.min(1.5, fit));
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  // Touch : pan (1 doigt) et pinch (2 doigts)
  const touchDistance = (t: React.TouchList) =>
    Math.hypot(t[1].clientX - t[0].clientX, t[1].clientY - t[0].clientY);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const c = containerRef.current;
    if (!c) return;
    if (e.touches.length === 2) {
      touchRef.current = {
        type: "pinch",
        distance: touchDistance(e.touches),
        zoom,
      };
      return;
    }
    if (e.touches.length === 1) {
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const coords = getCanvasCoordinates(x, y);
      // En mode édition mobile : glisser la plante sélectionnée
      if (coords && editable && selectedPlant && onPlantMove) {
        const plant = getPlantAtPosition(coords.x, coords.y);
        if (plant && plant.id === selectedPlant) {
          const pixelsToMeters = (pixels: number) => pixels / SCALE / zoom;
          const plantCenterXPx = metersToPixels(plant.pos_x);
          const plantCenterYPx = metersToPixels(plant.pos_y);
          const offsetX = pixelsToMeters(coords.x - plantCenterXPx);
          const offsetY = pixelsToMeters(coords.y - plantCenterYPx);
          touchRef.current = { type: "plantDrag", plant, offsetX, offsetY };
          setDraggingPlant({
            plant,
            startX: coords.x,
            startY: coords.y,
            offsetX,
            offsetY,
          });
          return;
        }
      }
      touchRef.current = {
        type: "pan",
        scrollLeft: c.scrollLeft,
        scrollTop: c.scrollTop,
        clientX: x,
        clientY: y,
        startX: x,
        startY: y,
        committed: false,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const c = containerRef.current;
    const t = touchRef.current;
    if (!c || !t) return;
    if (t.type === "plantDrag" && e.touches.length === 1) {
      e.preventDefault();
      const coords = getCanvasCoordinates(e.touches[0].clientX, e.touches[0].clientY);
      if (!coords) return;
      const pixelsToMeters = (pixels: number) => pixels / SCALE / zoom;
      const newCenterX = pixelsToMeters(coords.x) - t.offsetX;
      const newCenterY = pixelsToMeters(coords.y) - t.offsetY;
      const gridStep = 1;
      const snappedX = Math.round(newCenterX / gridStep) * gridStep;
      const snappedY = Math.round(newCenterY / gridStep) * gridStep;
      const plantLength =
        t.plant.length ??
        (t.plant.plant_id.width ? t.plant.plant_id.width : 1);
      const plantWidth =
        t.plant.width ??
        (t.plant.plant_id.width ? t.plant.plant_id.width : 1);
      const plantSpacing =
        t.plant.spacing ?? (t.plant.plant_id.spacing ?? 0.1);
      const minX = plantLength / 2 + plantSpacing;
      const maxX = width - plantLength / 2 - plantSpacing;
      const minY = plantWidth / 2 + plantSpacing;
      const maxY = height - plantWidth / 2 - plantSpacing;
      const clampedX = Math.max(minX, Math.min(maxX, snappedX));
      const clampedY = Math.max(minY, Math.min(maxY, snappedY));

      // Vérifier les collisions
      const collides = checkCollision(t.plant.id, clampedX, clampedY);
      setHasCollision(collides);

      plantDragCurrentRef.current = { id: t.plant.id, pos_x: clampedX, pos_y: clampedY };
      setDraggingPlant({
        plant: { ...t.plant, pos_x: clampedX, pos_y: clampedY },
        startX: coords.x,
        startY: coords.y,
        offsetX: t.offsetX,
        offsetY: t.offsetY,
      });
      return;
    }
    if (t.type === "pan" && e.touches.length === 1) {
      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      if (!t.committed) {
        const dist = Math.hypot(x - t.startX, y - t.startY);
        if (dist > PAN_THRESHOLD_PX) {
          touchRef.current = { ...t, committed: true };
        } else return;
      }
      e.preventDefault();
      const dx = t.clientX - x;
      const dy = t.clientY - y;
      const maxX = Math.max(0, c.scrollWidth - c.clientWidth);
      const maxY = Math.max(0, c.scrollHeight - c.clientHeight);
      c.scrollLeft = Math.max(0, Math.min(t.scrollLeft + dx, maxX));
      c.scrollTop = Math.max(0, Math.min(t.scrollTop + dy, maxY));
    } else if (t.type === "pinch" && e.touches.length === 2) {
      e.preventDefault();
      const d = touchDistance(e.touches);
      if (d < 10) return;
      const ratio = d / t.distance;
      // Limiter le zoom sur mobile pour éviter le scroll horizontal
      const maxZoom = getMaxZoom();
      const minZoom = fitZoomRef.current * 0.5;
      const newZoom = Math.max(minZoom, Math.min(maxZoom, t.zoom * ratio));
      setZoom(newZoom);
      touchRef.current = { type: "pinch", distance: d, zoom: newZoom };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const was = touchRef.current;
    if (e.touches.length < 2) touchRef.current = null;
    if (e.touches.length === 0 && was?.type === "plantDrag" && onPlantMove) {
      const final = plantDragCurrentRef.current;
      // Ne pas sauvegarder si collision
      if (final && !hasCollision) {
        onPlantMove(final.id, final.pos_x, final.pos_y);
      }
      plantDragCurrentRef.current = null;
      setDraggingPlant(null);
      setHasCollision(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onMove = (ev: TouchEvent) => {
      const t = touchRef.current;
      if (!t) return;
      if (t.type === "pinch" && ev.touches.length === 2) ev.preventDefault();
      if (t.type === "pan" && t.committed && ev.touches.length === 1) ev.preventDefault();
      if (t.type === "plantDrag" && ev.touches.length === 1) ev.preventDefault();
    };
    canvas.addEventListener("touchmove", onMove, { passive: false });
    return () => canvas.removeEventListener("touchmove", onMove);
  }, []);

  // Gérer le pan, le drag et le clic maintenu même si la souris sort du canvas
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      // Si on est en train de déplacer une plante
      if (draggingPlant && canvasRef.current && containerRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const pixelsToMeters = (pixels: number) => pixels / SCALE / zoom;
        const newCenterX = pixelsToMeters(x) - draggingPlant.offsetX;
        const newCenterY = pixelsToMeters(y) - draggingPlant.offsetY;

        // Aligner sur la grille (snap tous les mètres)
        const gridStep = 1;
        const snappedX = Math.round(newCenterX / gridStep) * gridStep;
        const snappedY = Math.round(newCenterY / gridStep) * gridStep;

        // Vérifier les limites du jardin
        const plantLength =
          draggingPlant.plant.length ??
          (draggingPlant.plant.plant_id.width
            ? draggingPlant.plant.plant_id.width
            : 1);
        const plantWidth =
          draggingPlant.plant.width ??
          (draggingPlant.plant.plant_id.width
            ? draggingPlant.plant.plant_id.width
            : 1);
        const plantSpacing =
          draggingPlant.plant.spacing ??
          (draggingPlant.plant.plant_id.spacing ?? 0.1);

        const minX = plantLength / 2 + plantSpacing;
        const maxX = width - plantLength / 2 - plantSpacing;
        const minY = plantWidth / 2 + plantSpacing;
        const maxY = height - plantWidth / 2 - plantSpacing;

        const clampedX = Math.max(minX, Math.min(maxX, snappedX));
        const clampedY = Math.max(minY, Math.min(maxY, snappedY));

        // Vérifier les collisions
        const collides = checkCollision(draggingPlant.plant.id, clampedX, clampedY);
        setHasCollision(collides);

        // Mettre à jour la position de la plante en temps réel
        setDraggingPlant({
          ...draggingPlant,
          plant: {
            ...draggingPlant.plant,
            pos_x: clampedX,
            pos_y: clampedY,
          },
        });
        return;
      }
      const container = containerRef.current;
      if (!container) return;

      // Gérer le pan
      if (isPanning && panStart && panStartScroll) {
        const deltaX = panStart.x - e.clientX;
        const deltaY = panStart.y - e.clientY;

        const newScrollX = panStartScroll.x + deltaX;
        const newScrollY = panStartScroll.y + deltaY;

        // Limiter le scroll aux limites du conteneur
        const maxScrollX = container.scrollWidth - container.clientWidth;
        const maxScrollY = container.scrollHeight - container.clientHeight;

        container.scrollLeft = Math.max(0, Math.min(newScrollX, maxScrollX));
        container.scrollTop = Math.max(0, Math.min(newScrollY, maxScrollY));
        return;
      }
    };

    const handleGlobalMouseUp = () => {
      if (isPanning) {
        setIsPanning(false);
        setPanStart(null);
        setPanStartScroll(null);
      }

      if (holdingButton) {
        if (holdingButton.timer) {
          clearTimeout(holdingButton.timer);
        }
        setHoldingButton(null);
        setHoveredPlant(null);
        setTooltipPosition(null);
      }

      // Si on termine le drag d'une plante, sauvegarder la nouvelle position
      if (draggingPlant && onPlantMove) {
        const finalPlant = draggingPlant.plant;
        // Ne pas sauvegarder si collision
        if (!hasCollision) {
          onPlantMove(finalPlant.id, finalPlant.pos_x, finalPlant.pos_y);
        }
        setDraggingPlant(null);
        setHasCollision(false);
      }
    };

    if (isPanning || draggingPlant || holdingButton) {
      window.addEventListener("mousemove", handleGlobalMouseMove);
      window.addEventListener("mouseup", handleGlobalMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleGlobalMouseMove);
        window.removeEventListener("mouseup", handleGlobalMouseUp);
      };
    }
  }, [
    isPanning,
    panStart,
    panStartScroll,
    holdingButton,
    draggingPlant,
    hasCollision,
    checkCollision,
    onPlantMove,
    width,
    height,
    zoom,
  ]);

  // Dessiner la minimap
  const drawMinimap = useCallback(() => {
    const minimapCanvas = minimapRef.current;
    const container = containerRef.current;
    if (!minimapCanvas || !container) return;

    const ctx = minimapCanvas.getContext("2d");
    if (!ctx) return;

    // Taille de la minimap (fixe)
    const minimapWidth = 200;
    const minimapHeight = 200;
    minimapCanvas.width = minimapWidth;
    minimapCanvas.height = minimapHeight;

    // Ratio de réduction (utiliser les dimensions de base, pas avec zoom)
    const scaleX = minimapWidth / baseCanvasWidth;
    const scaleY = minimapHeight / baseCanvasHeight;

    // Effacer
    ctx.clearRect(0, 0, minimapWidth, minimapHeight);

    // Fond blanc
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, minimapWidth, minimapHeight);

    // Dessiner le jardin en miniature
    ctx.fillStyle = "#dcfce7";
    ctx.fillRect(0, 0, minimapWidth, minimapHeight);

    // Dessiner les plantes en miniature (utiliser les coordonnées de base sans zoom)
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

      const plantLengthPx = plantLength * SCALE;
      const plantWidthPx = plantWidth * SCALE;

      // Aligner les plantes sur la grille
      const gridStep = 1;
      const plantCenterX = plant.pos_x;
      const plantCenterY = plant.pos_y;

      const topLeftX =
        Math.floor((plantCenterX - plantLength / 2) / gridStep) * gridStep;
      const topLeftY =
        Math.floor((plantCenterY - plantWidth / 2) / gridStep) * gridStep;

      const plantX = topLeftX * SCALE;
      const plantY = topLeftY * SCALE;

      // Couleur selon le statut
      let color = "#22c55e";
      if (plant.status_id) {
        const statusName = plant.status_id.name.toLowerCase();
        if (statusName.includes("malade") || statusName.includes("mort")) {
          color = "#ef4444";
        } else if (statusName.includes("récolte")) {
          color = "#f59e0b";
        } else if (statusName.includes("croissance")) {
          color = "#3b82f6";
        }
      }

      ctx.fillStyle = color;
      ctx.fillRect(
        plantX * scaleX,
        plantY * scaleY,
        plantLengthPx * scaleX,
        plantWidthPx * scaleY
      );
    });

    // Dessiner le rectangle de la zone visible (rouge comme dans l'image)
    const visibleX = container.scrollLeft * scaleX;
    const visibleY = container.scrollTop * scaleY;
    const visibleWidth = container.clientWidth * scaleX;
    const visibleHeight = container.clientHeight * scaleY;

    ctx.strokeStyle = "#ef4444"; // Rouge
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.strokeRect(visibleX, visibleY, visibleWidth, visibleHeight);

    // Fond semi-transparent pour la zone visible
    ctx.fillStyle = "rgba(239, 68, 68, 0.1)";
    ctx.fillRect(visibleX, visibleY, visibleWidth, visibleHeight);
  }, [baseCanvasWidth, baseCanvasHeight, plants]);

  // Redessiner quand les données changent
  useEffect(() => {
    draw();
  }, [draw]);

  // Redessiner quand hoveredPlant change pour mettre à jour la surbrillance
  useEffect(() => {
    requestAnimationFrame(() => {
      draw();
    });
  }, [hoveredPlant, draw]);

  // Mettre à jour la minimap quand le scroll change
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateMinimap = () => {
      drawMinimap();
    };

    container.addEventListener("scroll", updateMinimap);
    updateMinimap(); // Dessiner immédiatement

    return () => {
      container.removeEventListener("scroll", updateMinimap);
    };
  }, [drawMinimap]);

  // Redessiner la minimap quand les plantes changent
  useEffect(() => {
    drawMinimap();
  }, [drawMinimap, plants]);

  // Gérer le clic sur la minimap pour naviguer
  const handleMinimapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const minimapCanvas = minimapRef.current;
    const container = containerRef.current;
    if (!minimapCanvas || !container) return;

    const rect = minimapCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Ratio de réduction (utiliser les dimensions de base)
    const scaleX = baseCanvasWidth / minimapCanvas.width;
    const scaleY = baseCanvasHeight / minimapCanvas.height;

    // Convertir la position du clic en position de scroll
    const scrollX = x * scaleX - container.clientWidth / 2;
    const scrollY = y * scaleY - container.clientHeight / 2;

    // Limiter aux limites
    const maxScrollX = container.scrollWidth - container.clientWidth;
    const maxScrollY = container.scrollHeight - container.clientHeight;

    container.scrollTo({
      left: Math.max(0, Math.min(scrollX, maxScrollX)),
      top: Math.max(0, Math.min(scrollY, maxScrollY)),
      behavior: "smooth",
    });
  };

  return (
    <div className="w-full px-2 sm:px-4 py-4">
      <div className="relative mx-auto w-full max-w-full overflow-hidden rounded-lg bg-[var(--bg-tertiary)] p-3 sm:p-4 shadow-lg">
        <div className="mb-2 sm:mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
            Vue 2D du jardin
          </h3>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end sm:justify-start">
            {isMobile && (
              <button
                type="button"
                onClick={handleFitToView}
                className="min-h-[44px] min-w-[44px] px-4 rounded-lg bg-[var(--btn-primary2)] text-white text-sm font-medium shadow-sm active:scale-[0.98]"
                aria-label="Tout voir"
              >
                Tout voir
              </button>
            )}
            <div className="flex items-center gap-0.5 sm:gap-1 rounded-lg bg-[var(--bg-secondary)] overflow-hidden border border-[var(--border)]">
              <button
                type="button"
                onClick={handleZoomOut}
                className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-2 sm:py-1 flex items-center justify-center text-lg sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors"
                title="Zoom arrière"
                aria-label="Zoom arrière"
              >
                −
              </button>
              <span className="px-2 min-h-[44px] flex items-center text-xs text-[var(--text-secondary)]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-2 sm:py-1 flex items-center justify-center text-lg sm:text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors"
                title="Zoom avant"
                aria-label="Zoom avant"
              >
                +
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="min-h-[44px] min-w-[44px] sm:min-w-0 sm:px-2 sm:py-1 flex items-center justify-center text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors"
                title="Réinitialiser le zoom"
                aria-label="Réinitialiser le zoom"
              >
                ⟲
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-3 sm:gap-4">
          <div
            ref={containerRef}
            className="relative flex-1 min-w-0 rounded-lg bg-[var(--bg-secondary)] select-none overscroll-contain lg:overflow-auto"
            style={{
              maxHeight: isMobile ? undefined : "min(70vh, 600px)",
              touchAction: "none",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onMouseLeave={() => {
                if (isPanning) {
                  setIsPanning(false);
                  setPanStart(null);
                  setPanStartScroll(null);
                }
                // Si on sort du canvas pendant le maintien du bouton, masquer les détails
                if (holdingButton) {
                  if (holdingButton.timer) {
                    clearTimeout(holdingButton.timer);
                  }
                  setHoldingButton(null);
                  setHoveredPlant(null);
                  setTooltipPosition(null);
                }
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`rounded-lg ${
                isPanning ? "cursor-grabbing" : "cursor-default"
              }`}
              style={{
                display: "block",
                pointerEvents: "auto",
              }}
            />
          </div>
          {/* Minimap : cachée sur mobile pour plus de place */}
          {!isMobile && (
            <div ref={minimapContainerRef} className="flex-shrink-0">
              <div className="rounded-lg shadow-lg bg-[var(--bg-secondary)] p-2">
                <canvas
                  ref={minimapRef}
                  onClick={handleMinimapClick}
                  className="cursor-pointer"
                  style={{ display: "block" }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs text-[var(--text-secondary)] bg-[var(--bg-secondary)] rounded-md px-2 py-1.5">
            <div className="min-w-0 truncate">
              {width}m × {height}m · {Math.round(zoom * 100)}%
            </div>
            <div className="flex-shrink-0">
              {isMobile ? (
                editable
                  ? "Tapez une plante pour la sélectionner · Glissez pour la déplacer"
                  : "Glissez pour déplacer · Pincez pour zoomer"
              ) : (
                "Shift + clic pour déplacer"
              )}
            </div>
          </div>
          {/* Légende : masquée sur mobile pour garder l’écran lisible */}
          <div className="hidden sm:flex flex-wrap items-center gap-4 rounded-md bg-[var(--bg-secondary)] px-3 py-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Maturation:
            </span>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#A8D5A8] bg-[#C8E6C8]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                0-25% (Jeune)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#8EC070] bg-[#A8D5A8]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                25-50% (Croissance)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#2E7D32] bg-[#8EC070]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                50-75% (Maturation)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#965929] bg-[#2E7D32]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                75-100% (Mature)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#965929] bg-[#965929]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                Récolte
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="h-3 w-3 rounded border border-[#F46C5E] bg-[#F46C5E]"></div>
              <span className="text-xs text-[var(--text-secondary)]">
                Malade/Mort
              </span>
            </div>
          </div>
        </div>

        {/* Tooltip pour afficher les informations de la plante */}
        {hoveredPlant && !editable && (
          <div
            className="fixed z-50 rounded-lg bg-gray-900 px-3 py-2 text-sm text-white shadow-lgbg-gray-800"
            style={{
              left: tooltipPosition ? `${tooltipPosition.x}px` : "50%",
              top: tooltipPosition ? `${tooltipPosition.y}px` : "50%",
              transform: "translate(10px, -100%)",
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
