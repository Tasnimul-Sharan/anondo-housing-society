"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  FaChevronLeft,
  FaChevronRight,
  FaExpand,
  FaPause,
  FaPlay,
} from "react-icons/fa";

const Lightbox = dynamic(() => import("./AGMLightbox"), { ssr: false });

const images = [
  "/clients/client-9.jpg",
  "/clients/client-10.jpg",
  "/clients/client-11.jpg",
  "/clients/client-12.jpg",
  "/clients/client-13.jpg",
  "/clients/client-14.jpg",
  "/clients/client-15.jpg",
  "/clients/client-16.jpg",
  "/clients/client-17.jpg",
  "/clients/client-18.jpg",
  "/clients/client-19.jpg",
  "/clients/client-20.jpg",
  "/clients/client-21.jpg",
  "/clients/client-22.jpg",
  "/clients/client-23.jpg",
  "/clients/client-24.jpg",
  "/clients/client-25.jpg",
  "/clients/client-26.jpg",
  "/clients/client-27.jpg",
  "/clients/client-28.jpg",
  "/clients/client-29.jpg",
  "/clients/client-30.jpg",
  "/clients/client-31.jpg",
  "/clients/client-32.jpg",
];

const AUTOPLAY_MS = 4500;
const SWIPE_CONFIDENCE_THRESHOLD = 8000;
const SWIPE_OFFSET_THRESHOLD = 55;

const slideVariants = {
  enter: ({ direction, reduced }) =>
    reduced
      ? { opacity: 0, x: 0, scale: 1 }
      : {
          x: direction >= 0 ? "100%" : "-100%",
          opacity: 0.35,
          scale: 0.96,
        },
  center: {
    zIndex: 1,
    x: "0%",
    opacity: 1,
    scale: 1,
  },
  exit: ({ direction, reduced }) =>
    reduced
      ? { opacity: 0, x: 0, scale: 1 }
      : {
          zIndex: 0,
          x: direction < 0 ? "100%" : "-100%",
          opacity: 0.35,
          scale: 0.96,
        },
};

export default function PresidentSection() {
  const prefersReducedMotion = useReducedMotion();
  const [[index, direction], setSlide] = useState([0, 1]);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const sectionRef = useRef(null);
  const thumbsRef = useRef(null);
  const thumbButtonsRef = useRef([]);
  const isInView = useInView(sectionRef, { amount: 0.25 });

  const total = images.length;
  const prevIndex = (index - 1 + total) % total;
  const nextIndex = (index + 1) % total;

  const autoplayActive =
    isPlaying &&
    !prefersReducedMotion &&
    !isHovered &&
    !isDragging &&
    !lightboxOpen &&
    isInView &&
    isTabVisible;

  const paginate = useCallback(
    (step) => {
      setSlide(([current]) => [
        (current + step + total) % total,
        step >= 0 ? 1 : -1,
      ]);
    },
    [total],
  );

  const goTo = useCallback((target) => {
    setSlide(([current]) => {
      if (target === current) return [current, 0];
      return [target, target > current ? 1 : -1];
    });
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (!autoplayActive) return undefined;
    const timer = window.setTimeout(() => {
      paginate(1);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplayActive, index, paginate]);

  useEffect(() => {
    const strip = thumbsRef.current;
    const activeThumb = thumbButtonsRef.current[index];
    if (!strip || !activeThumb) return;

    const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
    const targetLeft = Math.min(
      maxScroll,
      Math.max(
        0,
        activeThumb.offsetLeft -
          strip.clientWidth / 2 +
          activeThumb.clientWidth / 2,
      ),
    );

    if (Math.abs(strip.scrollLeft - targetLeft) < 2) return;

    strip.scrollTo({
      left: targetLeft,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [index, prefersReducedMotion]);

  const handleDragEnd = (_, { offset, velocity }) => {
    setIsDragging(false);
    const swipePower = Math.abs(offset.x) * velocity.x;
    if (
      offset.x < -SWIPE_OFFSET_THRESHOLD ||
      swipePower < -SWIPE_CONFIDENCE_THRESHOLD
    ) {
      paginate(1);
    } else if (
      offset.x > SWIPE_OFFSET_THRESHOLD ||
      swipePower > SWIPE_CONFIDENCE_THRESHOLD
    ) {
      paginate(-1);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      paginate(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      paginate(1);
    }
  };

  const slideCustom = { direction, reduced: Boolean(prefersReducedMotion) };

  const slideTransition = prefersReducedMotion
    ? { duration: 0.2 }
    : {
        x: { type: "spring", stiffness: 280, damping: 32, mass: 0.9 },
        opacity: { duration: 0.35, ease: "easeOut" },
        scale: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      };

  const overlayButtonClass =
    "grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-full border border-white/60 bg-white/90 text-secondary shadow-lg backdrop-blur-md transition-colors duration-500 hover:border-primary hover:bg-primary hover:text-white focus-visible:outline-primary";

  const controlButtonClass =
    "grid h-10 w-10 place-items-center rounded-full border border-gray-200 bg-white text-secondary shadow-sm transition-all transform duration-500 hover:scale-105 hover:border-primary hover:bg-primary hover:text-white";

  return (
    <section
      ref={sectionRef}
      className="mx-auto mt-12 w-full max-w-4xl px-5 pb-6"
    >
      <div className="text-center">
        <h2 className="mb-3 text-4xl font-extrabold text-gray-900">
          প্রশংসাপত্র
        </h2>
        <div className="mx-auto mb-6 mt-4 h-[3px] w-20 bg-primary" />
        <p className="mx-auto max-w-2xl text-gray-700 leading-relaxed">
          আনন্দ হাউজিং সোসাইটির বিশ্বাসযোগ্য উন্নয়ন, ব্যবস্থাপনা এবং নিয়মিত
          পেশাদার অভিজ্ঞ ব্যাক্তিদের নিয়ে গঠিত।
        </p>
      </div>

      {/* Main Animated Carousel */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="প্রশংসাপত্র ও প্লট হস্তান্তরের ছবি"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="mt-8 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-4"
      >
        <div className="group relative aspect-[3/2] w-full overflow-hidden rounded-2xl bg-slate-900 shadow-[0_20px_60px_-20px_rgba(0,114,188,0.28)] ring-1 ring-black/5">
          <AnimatePresence initial={false} custom={slideCustom}>
            <motion.div
              key={index}
              custom={slideCustom}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={slideTransition}
              drag={prefersReducedMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.45}
              dragDirectionLock
              onDragStart={() => setIsDragging(true)}
              onDragEnd={handleDragEnd}
              style={{ touchAction: "pan-y" }}
              className="absolute inset-0 cursor-grab select-none active:cursor-grabbing"
            >
              <Image
                src={images[index]}
                alt={`প্লট হস্তান্তরের ছবি ${index + 1}`}
                fill
                sizes="(max-width: 896px) 92vw, 856px"
                draggable={false}
                className="pointer-events-none select-none object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
            </motion.div>
          </AnimatePresence>

          {/* Preload adjacent slides once section is near/in view */}
          {isInView && (
            <div
              className="pointer-events-none absolute inset-0 -z-10 opacity-0"
              aria-hidden="true"
            >
              <Image
                src={images[nextIndex]}
                alt=""
                fill
                sizes="(max-width: 896px) 92vw, 856px"
                loading="eager"
              />
              <Image
                src={images[prevIndex]}
                alt=""
                fill
                sizes="(max-width: 896px) 92vw, 856px"
                loading="eager"
              />
            </div>
          )}

          {/* Top-left counter pill & Top-right fullscreen trigger */}
          <div
            lang="en"
            className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between sm:inset-x-4 sm:top-4"
          >
            <span className="rounded-full bg-black/55 px-3.5 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-md">
              {String(index + 1).padStart(2, "0")} / {total}
            </span>

            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              onClick={() => setLightboxOpen(true)}
              aria-label={`View handover photo ${index + 1} fullscreen`}
              className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur-md transition-colors duration-500 hover:bg-primary"
            >
              <FaExpand className="text-xs" aria-hidden="true" />
            </motion.button>
          </div>

          {/* Overlay Prev / Next Buttons (Desktop / Tablet) */}
          <div className="pointer-events-none absolute inset-y-0 left-4 right-4 z-20 hidden items-center justify-between sm:flex">
            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
              onClick={() => paginate(-1)}
              aria-label="Previous handover photo"
              className={`pointer-events-auto ${overlayButtonClass}`}
            >
              <FaChevronLeft className="text-sm" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
              onClick={() => paginate(1)}
              aria-label="Next handover photo"
              className={`pointer-events-auto ${overlayButtonClass}`}
            >
              <FaChevronRight className="text-sm" aria-hidden="true" />
            </motion.button>
          </div>

          {/* Autoplay Progress Bar */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-white/25"
            aria-hidden="true"
          >
            {autoplayActive ? (
              <motion.div
                key={`progress-${index}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: AUTOPLAY_MS / 1000, ease: "linear" }}
                style={{ transformOrigin: "left" }}
                className="h-full w-full bg-primary"
              />
            ) : (
              <div
                className="h-full bg-primary/80 transition-all duration-300"
                style={{ width: `${((index + 1) / total) * 100}%` }}
              />
            )}
          </div>
        </div>

        {/* Interactive Thumbnail Strip */}
        <motion.div
          ref={thumbsRef}
          layoutScroll
          className="relative mt-4 flex gap-2.5 overflow-x-auto px-1 py-1.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Handover photo thumbnails"
        >
          {images.map((src, idx) => {
            const isActive = idx === index;
            return (
              <button
                key={src}
                ref={(el) => {
                  thumbButtonsRef.current[idx] = el;
                }}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Go to handover photo ${idx + 1}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative aspect-[3/2] w-16 shrink-0 overflow-hidden rounded-lg transition-all duration-300 sm:w-20 ${
                  isActive
                    ? "opacity-100 shadow-md"
                    : "opacity-55 hover:opacity-90"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
                {isActive && (
                  <motion.span
                    layoutId="president-active-thumb"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-inset ring-primary"
                  />
                )}
              </button>
            );
          })}
        </motion.div>

        {/* Bottom Controls Bar */}
        <div
          lang="en"
          className="mt-3 flex items-center justify-between gap-4 border-t border-gray-100 pt-3"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => paginate(-1)}
              className={`${controlButtonClass} sm:hidden`}
              aria-label="Previous handover photo"
            >
              <FaChevronLeft className="text-xs" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => paginate(1)}
              className={`${controlButtonClass} sm:hidden`}
              aria-label="Next handover photo"
            >
              <FaChevronRight className="text-xs" aria-hidden="true" />
            </button>
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setIsPlaying((playing) => !playing)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 text-xs font-medium text-secondary shadow-sm transition-all transform duration-500 hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-white"
                aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
                aria-pressed={!isPlaying}
              >
                {isPlaying ? (
                  <>
                    <FaPause className="text-[10px]" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <FaPlay className="ml-0.5 text-[10px]" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
            )}
          </div>

          <span
            aria-live="polite"
            className="text-sm font-medium tabular-nums text-gray-700"
          >
            {index + 1} / {total}
          </span>
        </div>
      </div>

      {/* Fullscreen Lightbox on Expand */}
      {lightboxOpen && (
        <Lightbox
          open={lightboxOpen}
          close={() => setLightboxOpen(false)}
          index={index}
          slides={images.map((src, idx) => ({
            src,
            alt: `প্লট হস্তান্তরের ছবি ${idx + 1}`,
          }))}
          on={{
            view: ({ index: currentIdx }) => {
              if (currentIdx !== index) {
                goTo(currentIdx);
              }
            },
          }}
        />
      )}
    </section>
  );
}

