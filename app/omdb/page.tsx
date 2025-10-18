// app/omdb/home.tsx
import axios from "axios";
import SearchBar, { PopularGrid } from "./SearchBar";

// ✅ ISR para toda la página (se regenera cada 1 hora)
export const revalidate = 3600;

type OmdbItem = {
  imdbID: string;
  Title: string;
  Year: string;
  Type: "movie" | "series" | "episode";
  Poster: string;
};

const API_KEY = "a1a4700d";
const BASE = "https://www.omdbapi.com/";

async function fetchSeed(term: string) {
  const { data } = await axios.get(BASE, {
    params: { apikey: API_KEY, s: term, type: "movie", page: 1 },
  });
  return (data?.Search as OmdbItem[]) ?? [];
}

async function getPopular(): Promise<OmdbItem[]> {
  // OMDb no tiene "popular", así que sembramos términos conocidos
  const seeds = ["Avengers", "Batman", "Spider", "Star Wars", "Harry Potter"];
  const lists = await Promise.all(seeds.map(fetchSeed));
  const map = new Map<string, OmdbItem>();
  lists.flat().forEach((m) => map.set(m.imdbID, m));
  return Array.from(map.values()).slice(0, 20);
}

export default async function HomeOMDB() {
  const popular = await getPopular(); // SSR

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="mx-auto max-w-7xl px-4 py-8">
        <header className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">OMDb Explorer</h1>
            <p className="mt-1 text-slate-400">
              Tendencias renderizadas en el servidor (SSR) + búsqueda y modales en tiempo real (CSR).
            </p>
          </div>
          <span className="rounded-full border border-slate-800 px-3 py-1 text-xs text-slate-400">
            Axios + Tailwind
          </span>
        </header>

        {/* 🔎 Búsqueda (CSR con su propio modal) */}
        <div className="mt-6">
          <SearchBar />
        </div>

        {/* 🎬 Populares (SSR + modal manejado en el cliente) */}
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Populares ahora</h2>
          <PopularGrid items={popular} />
          {popular.length === 0 && (
            <p className="text-sm text-slate-400 mt-2">
              No se pudieron cargar las tendencias por ahora.
            </p>
          )}
        </section>
      </section>
    </main>
  );
}
