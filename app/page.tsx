"use client";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <div>
      <div className="absolute top-0 left-0 w-full z-0">
        <div className="flex justify-between items-center">
          <div className="absolute top-0 left-[-2%]">
            <Image
              src="/feuilleGauche.png"
              alt="Feuille"
              width={350}
              height={350}
              className="opacity-50"
            />
          </div>
          <div className="absolute top-0 right-[-2%]">
            <Image
              src="/feuilleGauche.png"
              alt="Feuille"
              width={350}
              height={350}
              className="rotate-180 opacity-50"
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center py-32">
        <div className="space-y-12">
          <h1 className="w-full font-pacifico text-8xl">
            Votre potager, simplifié
          </h1>
          <p className="text-2xl">
            Avec MyGarden, cultivez, améliorez et maximisez vos récoltes, saison
            après saison.
          </p>
          <Link
            href="/register"
            className="bg-[var(--btn-primary3)] text-white px-4 py-2 rounded-lg text-lg"
          >
            Commencer
          </Link>
        </div>
        <div className="">
          <Image
            src="/deco_mygarden3.png"
            alt="MyGarden"
            width={600}
            height={600}
          />
        </div>
      </div>
      <div style={{ backgroundColor: "var(--bg-secondary)" }}>
        <div className="relative top-0 left-0 w-full z-0">
          <div className="flex justify-between items-center">
            <div className="absolute top-[-7rem] left-[-4%]">
              <Image
                src="/feuille2.png"
                alt="Feuille"
                width={300}
                height={300}
                className="opacity-90 rotate-[-205deg]"
              />
            </div>
            <div className="absolute top-[-7rem] right-[-4%]">
              <Image
                src="/feuille2.png"
                alt="Feuille"
                width={300}
                height={300}
                className="rotate-[-25deg] opacity-90"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="w-1/3 space-y-8">
            <h2 className="font-pacifico text-6xl">C'est quoi ?</h2>
            <p className="text-2xl">
              Avec MyGarden, recréez votre jardin en 2D ou 3D et visualisez vos
              plantations avant même de les planter. Planifiez vos cultures,
              suivez des conseils personnalisés et optimisez vos récoltes saison
              après saison pour transformer votre potager en un espace productif
              et harmonieux.
            </p>
          </div>
          <div>
            <Image
              src="/deco_mygarden3.png"
              alt="MyGarden"
              width={600}
              height={600}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
