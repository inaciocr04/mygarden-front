"use client";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div className="overflow-x-hidden">
      <div className="absolute top-0 left-0 w-full z-0 pointer-events-none overflow-hidden">
        <div className="hidden sm:block absolute top-0 left-[-2%] opacity-50">
          <Image
            src="/feuilleGauche.png"
            alt=""
            width={350}
            height={350}
            className="w-[100px] sm:w-[180px] md:w-[250px] lg:w-[350px] h-auto"
          />
        </div>
        <div className="hidden sm:block absolute top-0 right-[-2%] opacity-50">
          <Image
            src="/feuilleGauche.png"
            alt=""
            width={350}
            height={350}
            className="rotate-180 w-[100px] sm:w-[180px] md:w-[250px] lg:w-[350px] h-auto"
          />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row items-center justify-center gap-8 sm:gap-12 py-12 sm:py-20 lg:py-32 px-4">
        <div className="space-y-6 sm:space-y-8 sm:space-y-12 text-center lg:text-left order-2 lg:order-1 max-w-xl">
          <h1 className="font-pacifico text-3xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl text-[var(--text-primary)]">
            Votre potager, simplifié
          </h1>
          <p className="text-base sm:text-xl md:text-2xl text-[var(--text-secondary)]">
            Avec MyGarden, cultivez, améliorez et maximisez vos récoltes, saison
            après saison.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center justify-center min-h-[44px] bg-[var(--btn-primary3)] text-white px-6 py-3 rounded-lg text-base sm:text-lg"
          >
            Commencer
          </Link>
        </div>
        <div className="order-1 lg:order-2 flex-shrink-0">
          <Image
            src="/deco_mygarden3.png"
            alt="MyGarden"
            width={600}
            height={600}
            className="w-48 h-48 sm:w-64 sm:h-64 md:w-80 md:h-80 lg:w-[400px] lg:h-[400px] xl:w-[500px] xl:h-[500px] object-contain"
          />
        </div>
      </div>
      <div className="relative bg-[var(--bg-secondary)] overflow-hidden">
        <div className="hidden sm:block absolute top-0 left-0 w-full z-0 pointer-events-none">
          <div className="absolute top-[-7rem] left-[-4%] opacity-70">
            <Image
              src="/feuille2.png"
              alt=""
              width={300}
              height={300}
              className="w-24 sm:w-40 md:w-56 h-auto opacity-90 rotate-[-205deg]"
            />
          </div>
          <div className="absolute top-[-7rem] right-[-4%] opacity-70">
            <Image
              src="/feuille2.png"
              alt=""
              width={300}
              height={300}
              className="w-24 sm:w-40 md:w-56 h-auto rotate-[-25deg] opacity-90"
            />
          </div>
        </div>
        <div className="flex flex-col lg:flex-row items-center justify-center gap-8 sm:gap-12 py-12 sm:py-16 px-4 lg:px-8 relative z-10">
          <div className="w-full lg:max-w-md xl:max-w-lg space-y-6 sm:space-y-8 text-center lg:text-left">
            <h2 className="font-pacifico text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-[var(--text-primary)]">
              C'est quoi ?
            </h2>
            <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-[var(--text-secondary)]">
              Avec MyGarden, recréez votre jardin en 2D ou 3D et visualisez vos
              plantations avant même de les planter. Planifiez vos cultures,
              suivez des conseils personnalisés et optimisez vos récoltes saison
              après saison pour transformer votre potager en un espace productif
              et harmonieux.
            </p>
          </div>
          <div className="flex-shrink-0">
            <Image
              src="/deco_mygarden3.png"
              alt="MyGarden"
              width={600}
              height={600}
              className="w-40 h-40 sm:w-56 sm:h-56 md:w-72 md:h-72 lg:w-80 lg:h-80 object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
