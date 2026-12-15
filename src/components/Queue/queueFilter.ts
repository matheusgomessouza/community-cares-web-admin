import * as interfaces from "@/types/interfaces";

export const PAGE_SIZE = 10;
export const KNOWN_TYPES = ["community-kitchen", "solidarity-kitchen", "shelter", "hospital"] as const;
export type TypeFilter = "all" | (typeof KNOWN_TYPES)[number];

// Volunteers type names and addresses with and without accents, so
// "sao joao" must find "São João".
function fold(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}

export function filterLocations(
  locations: interfaces.PendingLocationsProps[],
  search: string,
  type: TypeFilter,
) {
  const needle = fold(search);
  return locations.filter(
    (location) =>
      (type === "all" || location.type === type) &&
      (needle === "" || fold(location.name).includes(needle) || fold(location.address).includes(needle)),
  );
}

export function pageCount(total: number) {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}
