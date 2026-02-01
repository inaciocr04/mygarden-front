"use client";

import { useState, useRef } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Grid, Text } from "@react-three/drei";
import * as THREE from "three";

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

interface Garden3DProps {
  width: number; // Largeur du jardin en mètres
  height: number; // Hauteur du jardin en mètres
  plants: GardenPlant[];
}

// Composant pour gérer les clics sur les plantes (pour le curseur)
function PlantHoverHandler() {
  const { camera, raycaster, pointer, scene } = useThree();

  useFrame(() => {
    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    // Vérifier si on survole une plante
    const foundPlant = intersects.find(intersect => intersect.object.userData.plantId);
    
    if (foundPlant) {
      document.body.style.cursor = "pointer";
    } else {
      document.body.style.cursor = "default";
    }
  });

  return null;
}

// Composant pour une plante individuelle en 3D
function Plant3D({ 
  plant, 
  gardenWidth, 
  gardenHeight, 
  isSelected,
  onClick 
}: { 
  plant: GardenPlant; 
  gardenWidth: number; 
  gardenHeight: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Calculer les dimensions de la plante
  const defaultSize = plant.plant_id.width || 1;
  const plantLength = plant.length !== null && plant.length !== undefined ? plant.length : defaultSize;
  const plantWidth = plant.width !== null && plant.width !== undefined ? plant.width : defaultSize;
  
  // Utiliser spacing et height de garden_plants, sinon ceux de plant_id, sinon valeurs par défaut
  const plantSpacing = plant.spacing !== null && plant.spacing !== undefined 
    ? plant.spacing 
    : (plant.plant_id.spacing || 0.2);
  const plantHeight = plant.height !== null && plant.height !== undefined 
    ? plant.height 
    : (plant.plant_id.height || 0.15);

  // Calculer le pourcentage de maturation
  let maturityPercent = 0;
  if (plant.planted_on && plant.expected_harvest) {
    const plantedDate = new Date(plant.planted_on).getTime();
    const harvestDate = new Date(plant.expected_harvest).getTime();
    const currentDate = new Date().getTime();

    if (harvestDate > plantedDate) {
      const totalDuration = harvestDate - plantedDate;
      const elapsed = currentDate - plantedDate;
      maturityPercent = Math.max(0, Math.min(100, (elapsed / totalDuration) * 100));
    }
  }

  // Déterminer la couleur selon le statut et la maturation
  let color = "#8EC070"; // Vert par défaut

  if (plant.status_id) {
    const statusName = plant.status_id.name.toLowerCase();
    if (statusName.includes("malade") || statusName.includes("mort")) {
      color = "#F46C5E"; // Rouge
    } else if (statusName.includes("récolte")) {
      color = "#965929"; // Marron
    } else {
      // Utiliser la maturation pour la couleur
      if (maturityPercent > 0) {
        if (maturityPercent < 25) {
          color = "#C8E6C8";
        } else if (maturityPercent < 50) {
          color = "#A8D5A8";
        } else if (maturityPercent < 75) {
          color = "#8EC070";
        } else {
          color = "#2E7D32";
        }
      }
    }
  } else {
    // Pas de statut spécial : utiliser uniquement la maturation
    if (maturityPercent > 0) {
      if (maturityPercent < 25) {
        color = "#C8E6C8";
      } else if (maturityPercent < 50) {
        color = "#A8D5A8";
      } else if (maturityPercent < 75) {
        color = "#8EC070";
      } else {
        color = "#2E7D32";
      }
    }
  }

  return (
    <group 
      position={[plant.pos_x - gardenWidth / 2, 0, plant.pos_y - gardenHeight / 2]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Base de la plante (rectangle) */}
      <mesh 
        ref={meshRef} 
        position={[0, plantHeight / 2, 0]} 
        castShadow 
        receiveShadow
        userData={{ plantId: plant.id }}
      >
        <boxGeometry args={[plantLength, plantHeight, plantWidth]} />
        <meshStandardMaterial 
          color={isSelected ? "#3b82f6" : color}
          emissive={isSelected ? "#3b82f6" : "#000000"}
          emissiveIntensity={isSelected ? 0.3 : 0}
        />
      </mesh>

      {/* Nom de la plante flottant au-dessus */}
      <Text
        position={[0, plantHeight + 0.2, 0]}
        fontSize={0.25}
        color={isSelected ? "#3b82f6" : "#1f2937"}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#ffffff"
      >
        {plant.plant_id.name.length > 18 
          ? plant.plant_id.name.substring(0, 18) + "..." 
          : plant.plant_id.name}
      </Text>
    </group>
  );
}

// Composant principal pour la scène 3D
function GardenScene({ 
  width, 
  height, 
  plants, 
  selectedPlantId, 
  onPlantClick 
}: Garden3DProps & { 
  selectedPlantId: number | null; 
  onPlantClick: (plant: GardenPlant | null) => void;
}) {
  return (
    <>
      {/* Gestionnaire de survol pour le curseur */}
      <PlantHoverHandler />

      {/* Lumière ambiante */}
      <ambientLight intensity={0.6} />
      
      {/* Lumière directionnelle (soleil) */}
      <directionalLight
        position={[10, 10, 5]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-width / 2}
        shadow-camera-right={width / 2}
        shadow-camera-top={height / 2}
        shadow-camera-bottom={-height / 2}
      />

      {/* Lumière supplémentaire pour éclairer l'autre côté */}
      <directionalLight position={[-10, 5, -5]} intensity={0.3} />

      {/* Sol du jardin */}
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, 0, 0]} 
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onPlantClick(null);
        }}
      >
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#dcfce7" />
      </mesh>

      {/* Grille sur le sol */}
      <Grid
        args={[width, height]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#86efac"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#16a34a"
        fadeDistance={30}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid={false}
      />

      {/* Bordures du jardin */}
      <group>
        {/* Bordure avant */}
        <mesh position={[0, 0.1, height / 2]} castShadow>
          <boxGeometry args={[width, 0.2, 0.1]} />
          <meshStandardMaterial color="#16a34a" />
        </mesh>
        {/* Bordure arrière */}
        <mesh position={[0, 0.1, -height / 2]} castShadow>
          <boxGeometry args={[width, 0.2, 0.1]} />
          <meshStandardMaterial color="#16a34a" />
        </mesh>
        {/* Bordure gauche */}
        <mesh position={[-width / 2, 0.1, 0]} castShadow>
          <boxGeometry args={[0.1, 0.2, height]} />
          <meshStandardMaterial color="#16a34a" />
        </mesh>
        {/* Bordure droite */}
        <mesh position={[width / 2, 0.1, 0]} castShadow>
          <boxGeometry args={[0.1, 0.2, height]} />
          <meshStandardMaterial color="#16a34a" />
        </mesh>
      </group>

      {/* Plantes */}
      {plants.map((plant) => (
        <Plant3D 
          key={plant.id} 
          plant={plant} 
          gardenWidth={width} 
          gardenHeight={height}
          isSelected={selectedPlantId === plant.id}
          onClick={() => onPlantClick(plant)}
        />
      ))}
    </>
  );
}

// Composant pour afficher les détails de la plante
function PlantDetailsPanel({ 
  plant, 
  onClose 
}: { 
  plant: GardenPlant | null; 
  onClose: () => void;
}) {
  if (!plant) return null;

  const defaultSize = plant.plant_id.width || 1;
  const plantLength = plant.length !== null && plant.length !== undefined ? plant.length : defaultSize;
  const plantWidth = plant.width !== null && plant.width !== undefined ? plant.width : defaultSize;
  const plantHeight = plant.height !== null && plant.height !== undefined 
    ? plant.height 
    : (plant.plant_id.height || 0.15);
  const plantSpacing = plant.spacing !== null && plant.spacing !== undefined 
    ? plant.spacing 
    : (plant.plant_id.spacing || 0.2);

  return (
    <div className="absolute left-2 right-2 top-2 sm:left-auto sm:right-4 sm:top-4 sm:w-80 rounded-lg bg-white p-4 sm:p-6 shadow-xl z-10">
      <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2">
        <h3 className="text-lg sm:text-xl font-bold text-black truncate">{plant.plant_id.name}</h3>
        <button
          onClick={onClose}
          className="flex-shrink-0 w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
          aria-label="Fermer"
        >
          ✕
        </button>
      </div>

      {plant.plant_id.type_id && (
        <p className="mb-3 sm:mb-4 text-sm text-gray-600">
          <span className="font-medium text-gray-700">Type:</span> {plant.plant_id.type_id.name}
        </p>
      )}

      <div className="space-y-2 sm:space-y-3 text-sm">
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Position:</span>
          <span className="text-gray-600">
            ({Math.round(plant.pos_x)}m, {Math.round(plant.pos_y)}m)
          </span>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Dimensions:</span>
          <span className="text-gray-600">
            {plantLength.toFixed(1)}m × {plantWidth.toFixed(1)}m
          </span>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Hauteur:</span>
          <span className="text-gray-600">{plantHeight.toFixed(2)}m</span>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Espacement:</span>
          <span className="text-gray-600">{plantSpacing.toFixed(2)}m</span>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Planté le:</span>
          <span className="text-gray-600">
            {new Date(plant.planted_on).toLocaleDateString("fr-FR")}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <span className="font-medium text-gray-700">Récolte prévue:</span>
          <span className="text-gray-600">
            {new Date(plant.expected_harvest).toLocaleDateString("fr-FR")}
          </span>
        </div>
        {plant.status_id && (
          <div className="flex flex-wrap gap-x-1">
            <span className="font-medium text-gray-700">Statut:</span>
            <span className="text-gray-600">{plant.status_id.name}</span>
          </div>
        )}
        {plant.notes && (
          <div className="flex flex-wrap gap-x-1">
            <span className="font-medium text-gray-700">Notes:</span>
            <span className="text-gray-600 break-words">{plant.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Composant principal exporté
export default function Garden3D({ width, height, plants }: Garden3DProps) {
  const [selectedPlant, setSelectedPlant] = useState<GardenPlant | null>(null);

  // Calculer la position de la caméra pour voir tout le jardin
  const cameraDistance = Math.max(width, height) * 1.5;

  const handlePlantClick = (plant: GardenPlant | null) => {
    setSelectedPlant(plant);
  };

  return (
    <div className="relative w-full min-h-[280px] h-[50vh] sm:h-[400px] md:h-[600px] rounded-lg overflow-hidden bg-[var(--bg-tertiary)]">
      <Canvas
        shadows
        camera={{ position: [cameraDistance, cameraDistance, cameraDistance], fov: 50 }}
      >
        <PerspectiveCamera makeDefault position={[cameraDistance, cameraDistance, cameraDistance]} />
        <GardenScene 
          width={width} 
          height={height} 
          plants={plants}
          selectedPlantId={selectedPlant?.id || null}
          onPlantClick={handlePlantClick}
        />
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={Math.max(width, height) * 0.5}
          maxDistance={Math.max(width, height) * 3}
          minPolarAngle={0}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
      
      {/* Panneau de détails */}
      <PlantDetailsPanel 
        plant={selectedPlant} 
        onClose={() => setSelectedPlant(null)} 
      />
    </div>
  );
}
