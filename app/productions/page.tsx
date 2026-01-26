"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useFetch from "../../services/useEffect";
import { useNotification } from "../../contexts/NotificationContext";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface ProductionLog {
  id: number;
  garden_plant_id: {
    id: number;
    plant_id: {
      id: number;
      name: string;
    };
  };
  harvested_quantity: number;
  date: string;
  year: number;
  unit: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface ProductionLogsResponse {
  production_logs: ProductionLog[];
}

interface GardenPlant {
  id: number;
  plant_id: {
    id: number;
    name: string;
  };
}

interface GardenPlantsResponse {
  garden_plants: GardenPlant[];
}

export default function ProductionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showNotification } = useNotification();
  const [selectedGardenId, setSelectedGardenId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingLog, setEditingLog] = useState<ProductionLog | null>(null);
  const [formData, setFormData] = useState({
    garden_plant_id: "",
    harvested_quantity: "",
    unit: "g",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);


  const { data: productionLogsData, loading: productionLogsLoading } = useFetch(
    selectedGardenId ? `${API_URL}/api/garden/${selectedGardenId}/production-logs` : null
  );
  const productionLogsResponse = productionLogsData as ProductionLogsResponse | null;
  const productionLogs = productionLogsResponse?.production_logs || [];

  const { data: gardenPlantsData, loading: gardenPlantsLoading } = useFetch(
    selectedGardenId ? `${API_URL}/api/garden/${selectedGardenId}/plants` : null
  );
  const gardenPlantsResponse = gardenPlantsData as GardenPlantsResponse | null;
  const gardenPlants = gardenPlantsResponse?.garden_plants || [];


  // Récupérer le gardenId depuis les paramètres URL (obligatoire)
  useEffect(() => {
    const gardenIdParam = searchParams.get('gardenId');
    if (gardenIdParam) {
      const gardenId = parseInt(gardenIdParam, 10);
      if (!isNaN(gardenId)) {
        setSelectedGardenId(gardenId);
      }
    }
  }, [searchParams]);

  // Bloquer le scroll quand la modal est ouverte
  useEffect(() => {
    if (showForm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    // Nettoyer au démontage
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showForm]);

  // Déterminer les années disponibles
  const availableYears = Array.from(
    new Set(productionLogs.map((log) => log.year).filter((y) => y !== null && y !== undefined))
  ).sort((a, b) => b - a);

  useEffect(() => {
    if (availableYears.length > 0 && selectedYear === null) {
      // Sélectionner l'année courante si disponible, sinon la plus récente
      const currentYear = new Date().getFullYear();
      const yearToSelect = availableYears.includes(currentYear)
        ? currentYear
        : availableYears[0];
      setSelectedYear(yearToSelect);
    }
  }, [availableYears, selectedYear]);

  // Filtrer les récoltes par année sélectionnée
  const filteredProductionLogs = selectedYear
    ? productionLogs.filter((log) => log.year === selectedYear)
    : productionLogs;

  // Trier les productionLogs filtrés par date (plus récent en premier)
  const sortedProductionLogs = [...filteredProductionLogs].sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  // Fonction pour convertir une quantité en grammes (pour les calculs)
  const convertToGrams = (quantity: number, unit: string | null): number => {
    if (unit === 'kg') {
      return quantity * 1000;
    }
    return quantity;
  };

  // Calculer les statistiques (basées sur les récoltes filtrées par année)
  const statistics = (() => {
    const logsToAnalyze = filteredProductionLogs;
    if (logsToAnalyze.length === 0) {
      return {
        totalQuantity: 0,
        totalCount: 0,
        byPlant: [],
        byMonth: [],
        mostProductiveMonth: null,
        mostProductivePlant: null,
      };
    }

    // Total des récoltes (converti en grammes pour les calculs)
    const totalQuantityGrams = logsToAnalyze.reduce(
      (sum, log) => sum + convertToGrams(log.harvested_quantity, log.unit),
      0
    );
    const totalQuantity = totalQuantityGrams; // Garder en grammes pour les calculs
    const totalCount = logsToAnalyze.length;

    // Récoltes par plante (converti en grammes pour les calculs)
    const byPlantMap = new Map<string, { name: string; quantity: number; count: number }>();
    logsToAnalyze.forEach((log) => {
      const plantName = log.garden_plant_id?.plant_id?.name || "Plante inconnue";
      const existing = byPlantMap.get(plantName) || { name: plantName, quantity: 0, count: 0 };
      existing.quantity += convertToGrams(log.harvested_quantity, log.unit);
      existing.count += 1;
      byPlantMap.set(plantName, existing);
    });
    const byPlant = Array.from(byPlantMap.values())
      .sort((a, b) => b.quantity - a.quantity);

    // Récoltes par mois (converti en grammes pour les calculs)
    const byMonthMap = new Map<string, { month: string; quantity: number; count: number }>();
    logsToAnalyze.forEach((log) => {
      const date = new Date(log.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const monthLabel = date.toLocaleDateString("fr-FR", { year: "numeric", month: "long" });
      const existing = byMonthMap.get(monthKey) || { month: monthLabel, quantity: 0, count: 0 };
      existing.quantity += convertToGrams(log.harvested_quantity, log.unit);
      existing.count += 1;
      byMonthMap.set(monthKey, existing);
    });
    const byMonth = Array.from(byMonthMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12); // Derniers 12 mois

    // Mois le plus productif
    const mostProductiveMonth = byMonth.length > 0
      ? byMonth.reduce((max, month) => (month.quantity > max.quantity ? month : max), byMonth[0])
      : null;

    // Plante la plus productive
    const mostProductivePlant = byPlant.length > 0 ? byPlant[0] : null;

    return {
      totalQuantity,
      totalCount,
      byPlant,
      byMonth,
      mostProductiveMonth,
      mostProductivePlant,
    };
  })();

  const handleEdit = (log: ProductionLog) => {
    setEditingLog(log);
    setFormData({
      garden_plant_id: log.garden_plant_id.id.toString(),
      harvested_quantity: log.harvested_quantity.toString(),
      unit: log.unit || "g",
      date: log.date.split("T")[0],
      notes: log.notes || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (logId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette récolte ?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/production-logs/${logId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        showNotification("error", errorData.error || "Erreur lors de la suppression");
        return;
      }

      showNotification("success", "Récolte supprimée avec succès");
      window.location.reload();
    } catch (err) {
      showNotification("error", "Erreur lors de la suppression de la récolte");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGardenId) return;

    setIsSubmitting(true);
    try {
      const url = editingLog
        ? `${API_URL}/api/production-logs/${editingLog.id}`
        : `${API_URL}/api/garden/${selectedGardenId}/production-logs`;
      const method = editingLog ? "PUT" : "POST";

      // Pour l'édition, on n'envoie pas garden_plant_id car il ne peut pas être modifié
      const requestBody = editingLog
        ? {
            harvested_quantity: Number(formData.harvested_quantity),
            unit: formData.unit,
            date: formData.date,
            notes: formData.notes,
          }
        : {
            garden_plant_id: Number(formData.garden_plant_id),
            harvested_quantity: Number(formData.harvested_quantity),
            unit: formData.unit,
            date: formData.date,
            notes: formData.notes,
          };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.error || data.message || (editingLog ? "Erreur lors de la modification de la récolte" : "Erreur lors de l'ajout de la récolte");
        showNotification("error", errorMessage);
        return;
      }

      showNotification("success", editingLog ? "Récolte modifiée avec succès !" : "Récolte ajoutée avec succès !");
      setShowForm(false);
      setEditingLog(null);
      setFormData({
        garden_plant_id: "",
        harvested_quantity: "",
        unit: "g",
        date: new Date().toISOString().split("T")[0],
        notes: "",
      });
      // Recharger la page pour afficher les changements
      window.location.reload();
    } catch (err) {
      showNotification(
        "error",
        err instanceof Error
          ? err.message
          : (editingLog ? "Erreur lors de la modification de la récolte" : "Erreur lors de l'ajout de la récolte")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 ">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">Récoltes</h1>
          {selectedGardenId && gardenPlants.length > 0 && (
            <button
              onClick={() => setShowForm(true)}
              className="rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)]"
            >
              + Ajouter une récolte
            </button>
          )}
        </div>

        {/* Message si aucun gardenId n'est fourni */}
        {!selectedGardenId && (
          <div className="mb-6 rounded-lg bg-yellow-50 p-4 text-yellow-800">
            Aucun jardin spécifié. Veuillez accéder à cette page depuis un jardin.
          </div>
        )}

        {/* Sélecteur d'année */}
        {selectedGardenId && availableYears.length > 0 && (
          <div className="mb-6">
            <label htmlFor="year-select" className="mb-2 block text-sm font-medium text-gray-700">
              Année :
            </label>
            <select
              id="year-select"
              value={selectedYear || ""}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none"
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Statistiques et vue d'ensemble */}
        {selectedGardenId && filteredProductionLogs.length > 0 && (
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Total des récoltes */}
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-6 shadow-lg">
              <h3 className="text-sm font-medium text-blue-600">Total des récoltes</h3>
              <p className="mt-2 text-3xl font-bold text-blue-900">
                {statistics.totalQuantity >= 1000
                  ? (statistics.totalQuantity / 1000).toFixed(2) + " kg"
                  : statistics.totalQuantity.toFixed(2) + " g"}
              </p>
              <p className="mt-1 text-sm text-blue-700">
                {statistics.totalCount} récolte{statistics.totalCount > 1 ? "s" : ""}
              </p>
            </div>

            {/* Plante la plus productive */}
            {statistics.mostProductivePlant && (
              <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-6 shadow-lg">
                <h3 className="text-sm font-medium text-green-600">Plante la plus productive</h3>
                <p className="mt-2 text-xl font-bold text-green-900">
                  {statistics.mostProductivePlant.name}
                </p>
                <p className="mt-1 text-sm text-green-700">
                  {statistics.mostProductivePlant.quantity >= 1000
                    ? (statistics.mostProductivePlant.quantity / 1000).toFixed(2) + " kg"
                    : statistics.mostProductivePlant.quantity.toFixed(2) + " g"} au total
                </p>
              </div>
            )}

            {/* Mois le plus productif */}
            {statistics.mostProductiveMonth && (
              <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-6 shadow-lg">
                <h3 className="text-sm font-medium text-purple-600">Mois le plus productif</h3>
                <p className="mt-2 text-xl font-bold text-purple-900">
                  {statistics.mostProductiveMonth.month}
                </p>
                <p className="mt-1 text-sm text-purple-700">
                  {statistics.mostProductiveMonth.quantity >= 1000
                    ? (statistics.mostProductiveMonth.quantity / 1000).toFixed(2) + " kg"
                    : statistics.mostProductiveMonth.quantity.toFixed(2) + " g"} récolté
                </p>
              </div>
            )}

            {/* Moyenne par récolte */}
            <div className="rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 p-6 shadow-lg">
              <h3 className="text-sm font-medium text-orange-600">Moyenne par récolte</h3>
              <p className="mt-2 text-3xl font-bold text-orange-900">
                {statistics.totalCount > 0
                  ? (() => {
                      const avg = statistics.totalQuantity / statistics.totalCount;
                      return avg >= 1000
                        ? (avg / 1000).toFixed(2) + " kg"
                        : avg.toFixed(2) + " g";
                    })()
                  : "0"}
              </p>
              <p className="mt-1 text-sm text-orange-700">par récolte</p>
            </div>
          </div>
        )}

        {/* Graphique d'évolution et récoltes par plante */}
        {selectedGardenId && productionLogs.length > 0 && (
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Graphique d'évolution par mois */}
            <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
              <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
                Évolution des récoltes
              </h2>
              {statistics.byMonth.length > 0 ? (
                <div className="space-y-3">
                  {statistics.byMonth.map((month) => {
                    const maxQuantity = Math.max(
                      ...statistics.byMonth.map((m) => m.quantity),
                      1
                    );
                    const percentage = (month.quantity / maxQuantity) * 100;
                    return (
                      <div key={month.month} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-700">{month.month}</span>
                          <span className="text-gray-600">
                            {month.quantity >= 1000
                              ? (month.quantity / 1000).toFixed(2) + " kg"
                              : month.quantity.toFixed(2) + " g"} ({month.count} récolte
                            {month.count > 1 ? "s" : ""})
                          </span>
                        </div>
                        <div className="h-6 w-full overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[var(--btn-primary2)] to-[var(--btn-hover)] transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-600">Aucune donnée disponible</p>
              )}
            </div>

            {/* Récoltes par plante */}
            <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
              <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
                Récoltes par plante
              </h2>
              {statistics.byPlant.length > 0 ? (
                <div className="space-y-3">
                  {statistics.byPlant.map((plant) => {
                    const maxQuantity = Math.max(
                      ...statistics.byPlant.map((p) => p.quantity),
                      1
                    );
                    const percentage = (plant.quantity / maxQuantity) * 100;
                    return (
                      <div key={plant.name} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-700">{plant.name}</span>
                          <span className="text-gray-600">
                            {plant.quantity >= 1000
                              ? (plant.quantity / 1000).toFixed(2) + " kg"
                              : plant.quantity.toFixed(2) + " g"} ({plant.count} récolte
                            {plant.count > 1 ? "s" : ""})
                          </span>
                        </div>
                        <div className="h-6 w-full overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-gray-600">Aucune donnée disponible</p>
              )}
            </div>
          </div>
        )}

        {/* Modal pour ajouter une récolte */}
        {selectedGardenId && showForm && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-lg"
                onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowForm(false);
                setEditingLog(null);
                setFormData({
                  garden_plant_id: "",
                  harvested_quantity: "",
                  unit: "g",
                  date: new Date().toISOString().split("T")[0],
                  notes: "",
                });
              }
            }}
          >
            <div className="relative w-full max-w-md rounded-lg bg-[var(--bg-gradient)] p-6 shadow-xl">
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingLog(null);
                  setFormData({
                    garden_plant_id: "",
                    harvested_quantity: "",
                    unit: "g",
                    date: new Date().toISOString().split("T")[0],
                    notes: "",
                  });
                }}
                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
                aria-label="Fermer"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
              <h2 className="mb-4 text-xl font-semibold text-gray-900">
                {editingLog ? "Modifier la récolte" : "Ajouter une récolte"}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="garden_plant_id"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Plante *
                </label>
                <select
                  id="garden_plant_id"
                  required
                  disabled={!!editingLog}
                  value={formData.garden_plant_id}
                  onChange={(e) =>
                    setFormData({ ...formData, garden_plant_id: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">Sélectionner une plante</option>
                  {gardenPlants.map((gp) => (
                    <option key={gp.id} value={gp.id}>
                      {gp.plant_id?.name || "Plante inconnue"}
                    </option>
                  ))}
                </select>
                {editingLog && (
                  <p className="mt-1 text-xs text-gray-500">
                    La plante ne peut pas être modifiée pour une récolte existante
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="harvested_quantity"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Quantité récoltée *
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    id="harvested_quantity"
                    required
                    min="0"
                    step="0.01"
                    value={formData.harvested_quantity}
                    onChange={(e) =>
                      setFormData({ ...formData, harvested_quantity: e.target.value })
                    }
                    className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none"
                    placeholder="Ex: 2.5"
                  />
                  <select
                    id="unit"
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData({ ...formData, unit: e.target.value })
                    }
                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none"
                  >
                    <option value="g">g (grammes)</option>
                    <option value="kg">kg (kilos)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="date"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Date *
                </label>
                <input
                  type="date"
                  id="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Notes
                </label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  rows={3}
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 focus:border-[var(--btn-primary2)] focus:outline-none"
                  placeholder="Notes optionnelles sur la récolte..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)] disabled:opacity-50"
                >
                  {isSubmitting 
                    ? (editingLog ? "Modification en cours..." : "Ajout en cours...") 
                    : (editingLog ? "Modifier la récolte" : "Ajouter la récolte")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingLog(null);
                    setFormData({
                      garden_plant_id: "",
                      harvested_quantity: "",
                      unit: "g",
                      date: new Date().toISOString().split("T")[0],
                      notes: "",
                    });
                  }}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
        )}

        {/* Liste des productionLogs */}
        {selectedGardenId && (
          <>
            {productionLogsLoading === "Loading..." ? (
              <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
                <p>Chargement des récoltes...</p>
              </div>
            ) : sortedProductionLogs.length > 0 ? (
              <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
                <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
                  Récoltes {selectedYear ? `de ${selectedYear}` : ""} ({sortedProductionLogs.length})
                </h2>
                <div className="space-y-4">
                  {sortedProductionLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {log.garden_plant_id?.plant_id?.name || "Plante inconnue"}
                          </h3>
                          <div className="mt-2 space-y-1 text-sm text-gray-600">
                            <p>
                              <span className="font-medium">Quantité récoltée :</span>{" "}
                              {log.harvested_quantity.toFixed(2)} {log.unit || 'g'}
                            </p>
                            <p>
                              <span className="font-medium">Date :</span>{" "}
                              {new Date(log.date).toLocaleDateString("fr-FR", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })}
                            </p>
                            {log.notes && (
                              <p>
                                <span className="font-medium">Notes :</span> {log.notes}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="ml-4 flex gap-2">
                          <button
                            onClick={() => handleEdit(log)}
                            className="rounded-md bg-[var(--btn-primary2)] px-3 py-1 text-sm text-white hover:bg-[var(--btn-hover)]"
                          >
                            Modifier
                          </button>
                          <button
                            onClick={() => handleDelete(log.id)}
                            className="rounded-md bg-[var(--alert)] px-3 py-1 text-sm text-white hover:bg-[var(--alert)]/80"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : productionLogs.length > 0 ? (
              <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
                <p className="text-gray-600">
                  Aucune récolte enregistrée pour l'année {selectedYear}.
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  {availableYears.length > 0 && (
                    <>Années disponibles : {availableYears.join(", ")}</>
                  )}
                </p>
              </div>
            ) : (
              <div className="rounded-lg bg-[var(--bg-secondary)] p-6 shadow-lg">
                <p className="text-gray-600">
                  Aucune récolte enregistrée pour ce jardin.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

