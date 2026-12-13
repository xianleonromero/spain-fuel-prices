export type FuelId = "gasoleo-a" | "gasolina-95" | "gasolina-98" | "gasoleo-premium";

type Fuel = {
  id: FuelId;
  label: string;
  apiField: string;
};

// The id is what goes in the URL and in the database; apiField is the key in the Ministry's JSON.
export const FUELS: Fuel[] = [
  { id: "gasoleo-a", label: "Gasóleo A", apiField: "Precio Gasoleo A" },
  { id: "gasolina-95", label: "Gasolina 95 E5", apiField: "Precio Gasolina 95 E5" },
  { id: "gasolina-98", label: "Gasolina 98 E5", apiField: "Precio Gasolina 98 E5" },
  { id: "gasoleo-premium", label: "Gasóleo Premium", apiField: "Precio Gasoleo Premium" },
];

export function isFuelId(value: string): value is FuelId {
  return FUELS.some((fuel) => fuel.id === value);
}