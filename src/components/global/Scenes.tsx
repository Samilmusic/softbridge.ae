// One picture at a time, with a short forward camera move between them. The picture on show stays until the next one has
// loaded and decoded, so a slow network shows the old scene for longer and never an empty frame.
import * as React from "react";

export const media = (name: string) => `${import.meta.env.BASE_URL}media/global/${name}.webp`;
const SIZES = "(max-width: 1023px) 360px, 100vw", set = (n: string) => `${media(n)} 1100w, ${media(`${n}-wide`)} 1800w`;
export function preloadScene(name: string) { const im = new Image(); im.sizes = SIZES; im.srcset = set(name); }
export function Scenes({ name, alt }: { name: string; alt: string }) {
  const [on, setOn] = React.useState({ now: name, before: "", alt });
  React.useEffect(() => {
    if (name === on.now) return;
    let gone = false; const im = new Image(), show = () => { if (!gone) setOn((s) => ({ now: name, before: s.now, alt })); };
    im.onload = () => { if (im.decode) im.decode().then(show, show); else show(); };
    im.sizes = SIZES; im.srcset = set(name); im.src = media(name);
    return () => { gone = true; };
  }, [name, alt, on.now]);
  return (
    <div className="gb-scenes">
      {on.before && <img key={on.before} src={media(on.before)} srcSet={set(on.before)} sizes={SIZES} alt="" className="gb-scene" data-out />}
      <img key={on.now} src={media(on.now)} srcSet={set(on.now)} sizes={SIZES} alt={on.alt} loading="lazy" className="gb-scene" data-in={on.before ? "" : undefined} />
    </div>
  );
}
