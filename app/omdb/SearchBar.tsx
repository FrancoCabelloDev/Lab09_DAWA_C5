"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";

/* ===== Tipos compartidos ===== */
type ResultItem = {
  imdbID: string;
  Title: string;
  Year: string;
  Type: "movie" | "series" | "episode";
  Poster: string;
};

type FullDetail = {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  imdbRating: string;
  imdbID: string;
  Type: string;
  totalSeasons?: string;
};

const API_KEY = "a1a4700d";
const BASE = "https://www.omdbapi.com/";
const client = axios.create({ baseURL: BASE, timeout: 10000 });

/* ====== Barra de Búsqueda (CSR) con modal propio ====== */
export default function SearchBar() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<ResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<FullDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Debounce input
  const debouncedQ = useMemo(() => q.trim(), [q]);

  useEffect(() => {
    if (!debouncedQ) {
      setList([]);
      setError(null);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await client.get("", {
          params: { apikey: API_KEY, s: debouncedQ, page: 1 },
        });
        if (data.Response === "False") {
          setList([]);
          setError(data.Error ?? "Sin resultados");
        } else {
          setList(data.Search ?? []);
        }
      } catch {
        setError("Error al buscar. Intenta nuevamente.");
      } finally {
        setLoading(false);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [debouncedQ]);

  // Cargar detalle al abrir (por ID)
  useEffect(() => {
    const load = async () => {
      if (!openId) return;
      setLoadingDetail(true);
      try {
        const { data } = await client.get("", {
          params: { apikey: API_KEY, i: openId, plot: "full" },
        });
        setDetail(data);
      } catch {
        setDetail(null);
      } finally {
        setLoadingDetail(false);
      }
    };
    load();
  }, [openId]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
      <label htmlFor="search" className="mb-2 block text-sm font-medium text-slate-300">
        Busca películas o series
      </label>
      <div className="relative">
        <input
          id="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ej. Marvel, Suits 2012, Oppenheimer…"
          className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 pr-12 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <svg
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 opacity-70"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeWidth={1.6} d="M21 21l-4.3-4.3m1.6-5.2a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {/* Estado */}
      <div className="mt-3 min-h-6 text-sm text-slate-400">
        {loading && <span>Buscando…</span>}
        {!loading && error && <span>{error}</span>}
        {!loading && !error && debouncedQ && list.length === 0 && <span>Sin resultados.</span>}
      </div>

      {/* Resultados de búsqueda */}
      {list.length > 0 && (
        <CardsGrid items={list} onClickCard={(id) => setOpenId(id)} />
      )}

      {/* Modal de la búsqueda */}
      <DetailModal
        open={!!openId}
        title={loadingDetail ? "Cargando…" : detail?.Title ?? "Detalle"}
        onClose={() => setOpenId(null)}
      >
        {!loadingDetail && detail ? <DetailBody detail={detail} /> : <div className="p-2 text-slate-400">Cargando detalle…</div>}
      </DetailModal>
    </div>
  );
}

/* ====== Grid reutilizable ====== */
function CardsGrid({
  items,
  onClickCard,
}: {
  items: ResultItem[];
  onClickCard: (id: string) => void;
}) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((m) => (
        <li
          key={m.imdbID}
          className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
          onClick={() => onClickCard(m.imdbID)}
          title={`${m.Title} (${m.Year})`}
        >
          <div className="relative aspect-[2/3] w-full bg-slate-800">
            <img
              src={
                m.Poster !== "N/A"
                  ? m.Poster
                  : "https://placehold.co/400x600?text=No+Poster"
              }
              alt={m.Title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent opacity-0 transition group-hover:opacity-100" />
          </div>
          <div className="p-3">
            <h3 className="line-clamp-2 font-semibold">{m.Title}</h3>
            <p className="mt-1 text-sm text-slate-400">
              {m.Year} • {m.Type === "movie" ? "Película" : "Serie"}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ====== Cuerpo del detalle (reusable) ====== */
function DetailBody({ detail }: { detail: FullDetail }) {
  return (
    <div className="grid gap-4 md:grid-cols-[240px,1fr]">
      <img
        src={
          detail.Poster !== "N/A"
            ? detail.Poster
            : "https://placehold.co/400x600?text=No+Poster"
        }
        alt={detail.Title}
        className="mx-auto aspect-[2/3] w-full max-w-[240px] rounded-xl object-cover"
      />
      <div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
          <Badge>{detail.Year}</Badge>
          <Badge>{detail.Runtime}</Badge>
          {detail.imdbRating && detail.imdbRating !== "N/A" && (
            <Badge>IMDb {detail.imdbRating}</Badge>
          )}
        </div>

        <p className="mt-3 text-slate-200">{detail.Plot}</p>

        <div className="mt-4 grid gap-2 text-sm text-slate-300">
          <Info label="Género" value={detail.Genre} />
          <Info label="Director" value={detail.Director} />
          <Info label="Escritor" value={detail.Writer} />
          <Info label="Actores" value={detail.Actors} />
          <Info label="País" value={detail.Country} />
          <Info label="Idioma" value={detail.Language} />
          {detail.Type === "series" && detail.totalSeasons && (
            <Info label="Temporadas" value={detail.totalSeasons} />
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  if (!value || value === "N/A") return null;
  return (
    <p>
      <span className="mr-2 inline-block min-w-28 text-slate-400">{label}:</span>
      <span className="font-medium text-slate-200">{value}</span>
    </p>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-slate-700 px-2 py-0.5">
      {children}
    </span>
  );
}

/* ====== Modal accesible y reusable ====== */
function DetailModal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  // Cerrar con Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Enfoque inicial en botón Cerrar
  useEffect(() => {
    if (open) {
      const id = setTimeout(() => closeBtnRef.current?.focus(), 0);
      return () => clearTimeout(id);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      aria-hidden={!open}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 p-4">
          <h4 className="text-lg font-semibold text-slate-100">{title}</h4>
          <button
            ref={closeBtnRef}
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-2 py-1 text-sm text-slate-300 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Cerrar
          </button>
        </div>

        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

/* ====== PopularGrid exportado para usarlo desde SSR ====== */
export function PopularGrid({ items }: { items: ResultItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<FullDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Al hacer click en una tarjeta SSR, levantamos modal CSR y traemos detalle por ID
  useEffect(() => {
    const load = async () => {
      if (!openId) return;
      setLoadingDetail(true);
      try {
        const { data } = await client.get("", {
          params: { apikey: API_KEY, i: openId, plot: "full" },
        });
        setDetail(data);
      } catch {
        setDetail(null);
      } finally {
        setLoadingDetail(false);
      }
    };
    load();
  }, [openId]);

  return (
    <>
      <CardsGrid items={items} onClickCard={(id) => setOpenId(id)} />
      <DetailModal
        open={!!openId}
        title={loadingDetail ? "Cargando…" : detail?.Title ?? "Detalle"}
        onClose={() => setOpenId(null)}
      >
        {!loadingDetail && detail ? (
          <DetailBody detail={detail} />
        ) : (
          <div className="p-2 text-slate-400">Cargando detalle…</div>
        )}
      </DetailModal>
    </>
  );
}
