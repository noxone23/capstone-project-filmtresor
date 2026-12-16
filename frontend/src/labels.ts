export const FORMAT_LABELS: Record<string, string> = {
  dvd: "DVD",
  bluray: "Blu-ray",
  uhd: "4K Ultra HD",
  vhs: "VHS",
  digital: "Digital",
  other: "Anderes",
};

export const PACKAGING_LABELS: Record<string, string> = {
  standard: "Standard",
  steelbook: "Steelbook",
  mediabook: "Mediabook",
  slipcase: "Schuber",
  collectors: "Collector's Edition",
  other: "Andere",
};

// shorter names for the small badge on the card, the details window keeps the full names above
export const FORMAT_SHORT_LABELS: Record<string, string> = {
  uhd: "4K",
};

export const PACKAGING_SHORT_LABELS: Record<string, string> = {
  collectors: "Collector's",
};

// key and label of the five crew texts, in the order of the wireframe
export const CREW_FIELDS = [
  { key: "director", label: "Regie" },
  { key: "cinematography", label: "Kamera" },
  { key: "writer", label: "Drehbuch" },
  { key: "editor", label: "Schnitt" },
  { key: "productionDesign", label: "Szenenbild" },
] as const;
