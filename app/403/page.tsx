"use client";

import Link from "next/link";
import Image from "next/image";

export default function Forbidden403() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="flex justify-center">
          <div className="text-8xl sm:text-9xl font-bold text-[var(--alert)] opacity-20">
            403
          </div>
        </div>
        <div className="relative -mt-20 sm:-mt-24">
          <Image
            src="/deco_mygarden3.png"
            alt="MyGarden"
            width={200}
            height={200}
            className="w-32 h-32 sm:w-40 sm:h-40 mx-auto opacity-50"
          />
        </div>
        <h1 className="font-pacifico text-3xl sm:text-4xl md:text-5xl text-[var(--text-primary)]">
          Accès interdit
        </h1>
        <p className="text-base sm:text-lg text-[var(--text-secondary)]">
          Vous n&apos;avez pas les permissions nécessaires pour accéder à cette page.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <Link
            href="/gardens"
            className="inline-flex items-center justify-center min-h-[44px] bg-[var(--btn-primary2)] text-white px-6 py-3 rounded-lg text-base sm:text-lg hover:bg-[var(--btn-hover)] transition-colors"
          >
            Retour aux jardins
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[44px] bg-[var(--btn-primary3)] text-white px-6 py-3 rounded-lg text-base sm:text-lg hover:bg-[var(--btn-hover)] transition-colors"
          >
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
