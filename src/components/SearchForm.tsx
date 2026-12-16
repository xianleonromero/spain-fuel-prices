"use client";

import Form from "next/form";
import { useRef, useState, type ChangeEvent } from "react";
import { FUELS, type FuelId, isFuelId } from "@/lib/fuel";
import { NearbySearch } from "@/components/NearbySearch";
import type { Place } from "@/lib/queries";

type Props = {
  provinces: Place[];
  initialProvinceId?: string;
  initialMunicipalities?: Place[];
  initialMunicipalityId?: string;
  initialFuel?: FuelId;
};

const fieldClass = "w-full rounded-lg border border-line bg-surface px-3 py-2 disabled:opacity-60";

export function SearchForm({
  provinces,
  initialProvinceId = "",
  initialMunicipalities = [],
  initialMunicipalityId = "",
  initialFuel = "gasoleo-a",
}: Props) {
  const [provinceId, setProvinceId] = useState(initialProvinceId);
  const [municipalities, setMunicipalities] = useState(initialMunicipalities);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [fuel, setFuel] = useState(initialFuel);
  const request = useRef<AbortController | null>(null);

  async function handleProvinceChange(event: ChangeEvent<HTMLSelectElement>) {
    const id = event.target.value;
    setProvinceId(id);
    setMunicipalities([]);

    // If the user changes province again before the answer arrives, the old answer is ignored.
    request.current?.abort();
    if (!id) {
      setStatus("idle");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");

    try {
      const response = await fetch(`/api/municipalities?provincia=${id}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      setMunicipalities(await response.json());
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    }
  }

  function handleFuelChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isFuelId(event.target.value)) setFuel(event.target.value);
  }

  return (
    <>
      <Form action="/" className="grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div className="space-y-1">
          <label htmlFor="province" className="block text-sm font-medium">
            Provincia
          </label>
          {/* No name: the province isn't part of the URL, the municipality is enough. */}
          <select id="province" value={provinceId} onChange={handleProvinceChange} required className={fieldClass}>
            <option value="">Elige una provincia</option>
            {provinces.map((province) => (
              <option key={province.id} value={province.id}>
                {province.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="municipality" className="block text-sm font-medium">
            Municipio
          </label>
          <select
            key={provinceId}
            id="municipality"
            name="municipio"
            defaultValue={provinceId === initialProvinceId ? initialMunicipalityId : ""}
            disabled={!provinceId || status === "loading"}
            required
            aria-describedby={status === "error" ? "municipality-error" : undefined}
            className={fieldClass}
          >
            <option value="">
              {status === "loading" ? "Cargando municipios…" : "Elige un municipio"}
            </option>
            {municipalities.map((municipality) => (
              <option key={municipality.id} value={municipality.id}>
                {municipality.name}
              </option>
            ))}
          </select>
          {status === "error" && (
            <p id="municipality-error" role="alert" className="text-sm text-danger">
              No se pudieron cargar los municipios. Elige la provincia otra vez.
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="fuel" className="block text-sm font-medium">
            Combustible
          </label>
          <select id="fuel" name="combustible" value={fuel} onChange={handleFuelChange} className={fieldClass}>
            {FUELS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 font-medium text-page hover:bg-accent-hover"
        >
          Buscar
        </button>
      </Form>

      {/* Uses the fuel chosen in the form, so both searches always agree. */}
      <NearbySearch fuel={fuel} />
    </>
  );
}