import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FaPlay } from "react-icons/fa";

export default function VideoPreview({ videoId, title, poster }) {
  const [startMode, setStartMode] = useState(null);
  const preview = useRef(null);
  const player = useRef(null);

  useEffect(() => {
    if (startMode || !window.IntersectionObserver) return;
    const element = preview.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Do not fetch a YouTube player until the visitor reaches its preview.
    const observer = new IntersectionObserver(([entry]) => {
      if (motion.matches || entry.intersectionRatio < 0.2) return;
      setStartMode((current) => current || "automatic");
      observer.disconnect();
    }, { threshold: 0.2 });

    function observeIfAllowed() {
      if (!element) return;
      if (motion.matches) observer.disconnect();
      else observer.observe(element);
    }
    observeIfAllowed();
    motion.addEventListener("change", observeIfAllowed);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", observeIfAllowed);
    };
  }, [startMode]);

  useEffect(() => {
    if (startMode === "manual") player.current?.focus({ preventScroll: true });
  }, [startMode]);

  if (startMode) {
    return (
      <iframe ref={player}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=${startMode === "automatic" ? 1 : 0}&loop=1&playlist=${videoId}&playsinline=1&rel=0`}
        title={title} className="absolute inset-0 h-full w-full"
        allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" />
    );
  }

  return (
    <button ref={preview} type="button" lang="en" aria-label={`Play ${title}`}
      title={`Play ${title}`} onClick={() => setStartMode("manual")}
      className="absolute inset-0 grid h-full w-full place-items-center overflow-hidden focus-visible:outline-offset-[-4px]">
      <Image src={poster} alt="" fill sizes="(max-width: 768px) 100vw, 1152px" className="object-cover opacity-85" />
      <span className="relative grid h-14 w-14 place-items-center rounded-full bg-gray-950/90 text-white shadow-lg" aria-hidden="true"><FaPlay /></span>
    </button>
  );
}
