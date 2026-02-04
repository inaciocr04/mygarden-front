/**
 * Service Trefle : appels API vers /api/trefle
 */

export interface TreflePlant {
  id: number;
  common_name: string | null;
  slug: string;
  scientific_name: string;
  year: number | null;
  bibliography: string | null;
  author: string | null;
  status: string;
  rank: string;
  family_common_name: string | null;
  genus_id: number | null;
  image_url: string | null;
  synonyms: string[];
  genus: string;
  family: string;
  links: {
    self: string;
    plant: string;
    genus: string;
  };
}

export interface TrefleResponse {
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

export interface TrefleSearchParams {
  page?: number;
  q?: string;
}

/**
 * Récupère les plantes Trefle depuis l'API Next.js
 */
export async function fetchTreflePlants(
  params: TrefleSearchParams = {}
): Promise<TrefleResponse> {
  const searchParams = new URLSearchParams();
  if (params.page != null) searchParams.set("page", String(params.page));
  if (params.q) searchParams.set("q", params.q);

  const response = await fetch(`/api/trefle?${searchParams.toString()}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || `Erreur HTTP : ${response.status}`
    );
  }
  return response.json();
}
