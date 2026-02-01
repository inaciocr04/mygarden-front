# MyGarden - Frontend

Application web de gestion de jardins potagers avec visualisation 3D, construite avec Next.js 16.

## Prérequis

- Node.js >= 18
- npm ou yarn

## Installation

1. **Installer les dépendances**

```bash
cd mygarden-front
npm install
```

2. **Configurer l'environnement**

Créer un fichier `.env.local` à la racine :

```env
# URL de l'API backend
NEXT_PUBLIC_API_URL=http://localhost:8000

# Token API Trefle (pour la recherche de plantes)
NEXT_PUBLIC_TREFL_TOKEN_API=votre_token_trefle
```

## Lancement

### Développement

```bash
npm run dev
```

L'application est accessible sur `http://localhost:3000`

### Production

```bash
npm run build
npm run start
```

## Structure du projet

```
app/
├── admin/                    # Back-office administrateur
│   ├── gardens/              # Gestion des jardins
│   │   └── [id]/             # Détail d'un jardin
│   ├── plants/               # Gestion des plantes
│   ├── plant-types/          # Gestion des types
│   ├── statuses/             # Gestion des statuts
│   ├── users/                # Gestion des utilisateurs
│   ├── layout.tsx            # Layout admin avec sidebar
│   └── page.tsx              # Dashboard
├── api/
│   └── trefle/               # Proxy API Trefle
├── gardens/                  # Pages utilisateur jardins
│   ├── [id]/
│   │   ├── add-plant/        # Ajouter une plante
│   │   ├── edit/             # Modifier le jardin
│   │   └── page.tsx          # Vue du jardin (3D)
│   ├── create/               # Créer un jardin
│   └── page.tsx              # Liste des jardins
├── login/                    # Connexion
├── register/                 # Inscription
└── plants/                   # Catalogue de plantes

components/
├── AdminGuard.tsx            # Protection routes admin
├── AuthGuard.tsx             # Protection routes authentifiées
├── Garden3D.tsx              # Visualisation 3D du jardin
├── GardenCanvas.tsx          # Canvas 2D du jardin
├── nav.tsx                   # Navigation principale
├── footer.tsx                # Pied de page
└── ui/                       # Composants UI réutilisables
    ├── Button.tsx
    ├── Modal.tsx
    ├── Card.tsx
    └── Alert.tsx

contexts/
└── NotificationContext.tsx   # Système de notifications

services/
└── useEffect.tsx             # Hook fetch personnalisé
```

## Fonctionnalités

### Utilisateur

- **Authentification** : Inscription, connexion avec JWT
- **Jardins** : Créer, modifier, supprimer des jardins
- **Plantes** : Ajouter des plantes depuis l'API Trefle
- **Visualisation 3D** : Vue immersive du jardin avec React Three Fiber
- **Positionnement** : Placement des plantes sur une grille

### Administrateur

- **Dashboard** : Statistiques globales
- **Gestion utilisateurs** : CRUD complet
- **Gestion jardins** : CRUD + ajout de plantes
- **Gestion plantes** : Modification, suppression
- **Gestion types** : Types de plantes
- **Gestion statuts** : États des plantes (semé, planté, récolté...)

## Technologies

- **Framework** : Next.js 16 (App Router)
- **React** : 19.2
- **TypeScript** : 5
- **Styling** : Tailwind CSS 4
- **3D** : React Three Fiber + Three.js
- **API externe** : Trefle.io (catalogue de plantes)

## Scripts

| Commande | Description |
|----------|-------------|
| `npm run dev` | Lancer en développement |
| `npm run build` | Compiler pour production |
| `npm run start` | Lancer en production |
| `npm run lint` | Vérifier le code avec ESLint |

## Variables d'environnement

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | URL du backend API |
| `NEXT_PUBLIC_TREFL_TOKEN_API` | Token API Trefle.io |
