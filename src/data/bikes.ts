export const BikeModelId = {
  V4R: 0,
  C12: 1,
  S9: 2,
  VoltX: 3,
} as const;
export type BikeModelId = (typeof BikeModelId)[keyof typeof BikeModelId];

export const PaintId = {
  MatteCarbon: 0,
  RacingCrimson: 1,
  LiquidTitanium: 2,
  GhostWhite: 3,
} as const;
export type PaintId = (typeof PaintId)[keyof typeof PaintId];

export const Chapter = {
  Overview: 0,
  Powertrain: 1,
  Aerodynamics: 2,
  Cockpit: 3,
  Collection: 4,
} as const;
export type Chapter = (typeof Chapter)[keyof typeof Chapter];

export const ShowroomSection = {
  Lineup: 5,
  Compare: 6,
  Design: 7,
  Viewing: 8,
} as const;
export type ShowroomSection =
  (typeof ShowroomSection)[keyof typeof ShowroomSection];

export type ScrollTarget = Chapter | ShowroomSection;

export const LightMode = {
  DarkStudio: 0,
  CyberRain: 1,
  GoldenHour: 2,
} as const;
export type LightMode = (typeof LightMode)[keyof typeof LightMode];

export interface BikeSpec {
  power: number;
  torque: number;
  weight: number;
  zeroToHundred: number;
  redline: number;
}

export interface BikeModel {
  id: BikeModelId;
  name: string;
  suffix: string;
  type: string;
  spec: BikeSpec;
  paint: PaintId;
}

export const BIKES: readonly BikeModel[] = [
  {
    id: BikeModelId.V4R,
    name: "V4",
    suffix: "R",
    type: "Superbike",
    spec: {
      power: 218,
      torque: 124,
      weight: 172,
      zeroToHundred: 2.8,
      redline: 15500,
    },
    paint: PaintId.RacingCrimson,
  },
  {
    id: BikeModelId.C12,
    name: "C",
    suffix: "12",
    type: "Carbon Track Edition",
    spec: {
      power: 231,
      torque: 129,
      weight: 165,
      zeroToHundred: 2.6,
      redline: 16200,
    },
    paint: PaintId.MatteCarbon,
  },
  {
    id: BikeModelId.S9,
    name: "S",
    suffix: "9",
    type: "Stealth Café Racer",
    spec: {
      power: 116,
      torque: 98,
      weight: 188,
      zeroToHundred: 3.5,
      redline: 10500,
    },
    paint: PaintId.LiquidTitanium,
  },
  {
    id: BikeModelId.VoltX,
    name: "Volt",
    suffix: "X",
    type: "Electric Hyperbike",
    spec: {
      power: 246,
      torque: 230,
      weight: 209,
      zeroToHundred: 2.4,
      redline: 18000,
    },
    paint: PaintId.GhostWhite,
  },
];

export const CHAPTERS: readonly { id: Chapter; label: string }[] = [
  { id: Chapter.Overview, label: "Overview" },
  { id: Chapter.Powertrain, label: "Powertrain" },
  { id: Chapter.Aerodynamics, label: "Aerodynamics" },
  { id: Chapter.Cockpit, label: "Cockpit" },
  { id: Chapter.Collection, label: "Collection" },
];

export const PAINTS: readonly string[] = [
  "Matte Carbon",
  "Racing Crimson",
  "Liquid Titanium",
  "Ghost White",
];

export const LIGHTS: readonly { id: LightMode; label: string }[] = [
  { id: LightMode.DarkStudio, label: "Dark Studio" },
  { id: LightMode.CyberRain, label: "Cyber Rain" },
  { id: LightMode.GoldenHour, label: "Golden Hour" },
];
