import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCurrentPrices, historyPath } from "../../src/lib/ministry.ts";

function answer(stations: number, fecha: string) {
  return Response.json({
    Fecha: fecha,
    ListaEESSPrecio: Array.from({ length: stations }, (_, i) => ({ IDEESS: String(i) })),
    ResultadoConsulta: "OK",
  });
}

// Answers today's list and yesterday's (the Hist endpoint) with the given number of stations.
function stubMinistry(today: number, yesterday: number) {
  const fetchMock = vi.fn(async (url: string) =>
    url.includes("/EstacionesTerrestresHist/") ? answer(yesterday, "18/12/2026 0:00:00") : answer(today, "19/12/2026 15:35:32"),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("historyPath", () => {
  it("builds the Hist path with the day the API expects", () => {
    expect(historyPath("2026-12-18")).toBe("/EstacionesTerrestresHist/18-12-2026");
  });
});

describe("fetchCurrentPrices", () => {
  it("uses today's list when it's complete", async () => {
    const fetchMock = stubMinistry(11_500, 11_500);

    const response = await fetchCurrentPrices();

    expect(response.Fecha).toBe("19/12/2026 15:35:32");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses yesterday's list when today's comes empty", async () => {
    stubMinistry(0, 11_500);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const response = await fetchCurrentPrices();

    expect(response.Fecha).toBe("18/12/2026 0:00:00");
    expect(response.ListaEESSPrecio).toHaveLength(11_500);
  });

  it("fails, so nothing is saved, when both lists are incomplete", async () => {
    stubMinistry(0, 3);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(fetchCurrentPrices()).rejects.toThrow("0 stations today and 3 yesterday");
  });
});