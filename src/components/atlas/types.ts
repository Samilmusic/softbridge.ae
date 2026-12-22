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
  onReady?: () => void;
  onFail?: () => void;
}
