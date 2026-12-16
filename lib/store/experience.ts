import { create } from "zustand";

export type Room = "hero" | "bedroom" | "kitchen";
export type SceneName = Room | "lab" | "office" | "maquette";
export type Quality = "high" | "lite";

type Experience = {
  scroll: number;
  velocity: number;
  pointer: { x: number; y: number };
  cursorLabel: string;
  scene: SceneName;
  phase: "loading" | "ready" | "poster";
  quality: Quality;
  lamp: boolean;
  progress: number;
  sample: number;
  turn: number;
  chapter: number;
  live: boolean;
  loaded: string;
};

export const useExperience = create<Experience>(() => ({
  scroll: 0,
  velocity: 0,
  pointer: { x: 0, y: 0 },
  cursorLabel: "",
  scene: "hero",
  phase: "loading",
  quality: "lite",
  lamp: true,
  progress: 0,
  sample: 0,
  turn: 0,
  chapter: 0,
  live: false,
  loaded: "",
}));
