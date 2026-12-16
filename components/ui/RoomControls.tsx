"use client";

import { useEffect, useState } from "react";
import { useExperience } from "@/lib/store/experience";

export function RoomControls() {
  const lamp = useExperience((s) => s.lamp);
  const ready = useExperience((s) => s.phase === "ready");
  const [available, setAvailable] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    setAvailable(document.fullscreenEnabled);
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  return (
    <div className="flex gap-3 pointer-events-auto">
      {ready && (
        <button
          aria-label="Floor lamp"
          aria-pressed={lamp}
          data-cursor={lamp ? "Dim" : "Light"}
          onClick={() => useExperience.setState({ lamp: !lamp })}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 13h14L16 4H8zM12 13v7m-4 0h8M17 13v4" />
          </svg>
        </button>
      )}
      {available && (
        <button
          aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
          data-cursor={full ? "Exit" : "Expand"}
          onClick={async () => {
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else await document.documentElement.requestFullscreen();
            } catch {
              setAvailable(false);
            }
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={full ? "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5" : "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"}
            />
          </svg>
        </button>
      )}
    </div>
  );
}
