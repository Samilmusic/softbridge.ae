import type * as React from "react";
import type { SafeRect } from "./fit";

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
  /** Replaces `focus`: the part of the map element left free by the page. The seven emirates, or the chosen one, are fitted inside it and every emirate keeps its label. */
  safe?: SafeRect;
  /** Evening light. Read once, when the map is created. */
  dusk?: boolean;
  /** Elements inside this one marked [data-glass] are drawn as refracting glass over the map. */
  glassRoot?: React.RefObject<HTMLElement | null>;
  onReady?: () => void;
  onFail?: () => void;
}
