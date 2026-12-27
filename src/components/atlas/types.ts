import type * as React from "react";

export interface AtlasViewProps {
  /** Emirate in focus, or null for the whole country. */
  emirate: string | null;
  selectedKey: string | null;
  /** Jurisdiction keys to emphasise (for example the results of the setup finder). */
  highlight: string[];
  onSelectEmirate: (emirate: string | null) => void;
  onSelectPlace: (key: string) => void;
  /** Where the scene's centre should sit in the frame (0 to 1), to leave room for text over the map. */
  focus?: { x: number; y: number };
  /** Scroll-driven camera travel: a list of scenes and a position along it (0 = first scene, 1.5 = halfway between the second and third). */
  travel?: { scenes: string[]; t: number };
  /** Replaces the whole-country view, so a page can frame the map around its own layout. */
  overview?: { center: [number, number]; span: number; tilt: number; bearing: number };
  /** Evening light. Read once, when the map is created. */
  dusk?: boolean;
  /** Elements inside this one marked [data-glass] are drawn as refracting glass over the map. */
  glassRoot?: React.RefObject<HTMLElement | null>;
  onReady?: () => void;
  onFail?: () => void;
}
