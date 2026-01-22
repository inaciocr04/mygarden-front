import { NextRequest, NextResponse } from "next/server";

const TREFL_API_URL = "https://trefle.io/api/v1/plants";
const TREFL_SEARCH_URL = "https://trefle.io/api/v1/plants/search";
const TREFL_TOKEN = process.env.NEXT_PUBLIC_TREFL_TOKEN_API;

export async function GET(request: NextRequest) {
  if (!TREFL_TOKEN) {
    return NextResponse.json(
      {
        error: "Token Trefle non configuré",
        details:
          "La variable d'environnement NEXT_PUBLIC_TREFL_TOKEN_API n'est pas définie. Veuillez la configurer dans votre fichier .env.local",
      },
      { status: 500 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const page = searchParams.get("page") || "1";
  const q = searchParams.get("q") || "";

  // Si une recherche est fournie, utiliser l'endpoint de recherche
  // Sinon, utiliser l'endpoint normal pour la pagination
  const baseUrl = q ? TREFL_SEARCH_URL : TREFL_API_URL;

  // Construire l'URL avec les paramètres
  const params = new URLSearchParams({
    token: TREFL_TOKEN,
  });

  if (q) {
    // L'endpoint /search nécessite le paramètre q
    params.append("q", q);
  } else {
    // L'endpoint /plants supporte la pagination
    params.append("page", page);
  }

  try {
    const response = await fetch(`${baseUrl}?${params.toString()}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Erreur HTTP : ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de la récupération des données",
      },
      { status: 500 }
    );
  }
}
