"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import { FaQuoteLeft, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import SectionBadge from "./SectionBadge";

const testimonials = [
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Anondo Housing Society",
    image: "/testimonials/owner-01.jpg",
    tag: "বিশ্বাস",
    quote:
      "কিছু কিছু সোশ্যাল মিডিয়া না জেনে প্লটের বিপক্ষে অনেক কিছু বলে। আমরা দেশের বাইরে থাকাকালীন কিছুটা চিন্তিত ছিলাম। কিন্তু পরে খুঁজে দেখলাম, এগুলো সত্য নয়; হয়তো কারো প্ররোচনায় বা নিজেদের স্বার্থে এসব করা হচ্ছে।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Residential Plot Owner",
    image: "/testimonials/owner-02.jpg",
    tag: "নিজস্ব ঠিকানা",
    quote:
      "আমি এখানে থাকার মতো একটি ব্যবস্থা করেছি। এখানে বিভিন্ন ফলজ গাছ আছে—আম, কাঁঠাল, লিচুসহ অনেক ফলের গাছ। ছোট একটি পুকুরেরও ব্যবস্থা করেছি। এখন বাড়ি বানানোর পরিকল্পনা করছি।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Long-term Investor",
    image: "/testimonials/owner-03.jpg",
    tag: "ভ্যালু গ্রোথ",
    quote:
      "আমি করোনার টাইমে কিনছিলাম। তখনকার মার্কেট অনুপাতে যেটা কিনছি আমার মনে হইছে মানানসই। আমি চিটাগাং থেকে এসেছি আমার ভবিষ্যতে প্রতিষ্ঠানের ব্যবসা এখান থেকে গ্রো করার প্ল্যান আছে। তাই আমি আনন্দ হউজিং থেকে কমার্শিয়াল ও রেসিডেনশিয়াল প্লট কিনেছি। ",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Commercial & Residential Owner",
    image: "/testimonials/owner-04.jpg",
    tag: "বিনিয়োগ",
    quote:
      "আমরা রিসেন্টলি আনন্দ পরিবারের সাথে যুক্ত হইছি। আমাদের প্লটটা বুঝে পাইছি দুই মাস আগে। যে কমিটমেন্ট ছিল যে,আমাদের দুই মাসের মধ্যে প্লটটা রেজিস্ট্রি করে দেওয়ার এবং আনন্দ হউজিং সোসাইটি কমিটমেন্টটা টা ঠিক রাখছে । আনন্দ হউজিং এর এই কমিটমেন্টটা আমার খুব ভালো লাগছে।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Recent Plot Owner",
    image: "/testimonials/owner-05.jpg",
    tag: "কমিটমেন্ট",
    quote:
      "আমি ইনশাআল্লাহ শিগগিরই চেষ্টা করব বাড়ি বানানোর জন্য। আনন্দ হাউজিংয়ের পরিবেশ ও সার্ভিস আমার কাছে ভালো লেগেছে।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Future Home Builder",
    image: "/testimonials/owner-06.jpg",
    tag: "বাড়ি নির্মাণ",
    quote:
      "২০২৪ সালে আমার জায়গার মূল্য ছিল ২ কোটি ৪ লাখ টাকা। বর্তমানে ২০২৬ সালে আমাদের জায়গার মূল্য হয়েছে ২ কোটি ৫৪ লাখ টাকা।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Land Value Growth",
    image: "/testimonials/owner-07.jpg",
    tag: "মূল্য বৃদ্ধি",
    quote:
      "আনন্দ হাউজিং সার্ভিসে আমি খুবই আনন্দিত। তারা ভেরি ফ্রেন্ডলি। সব সময় কো অপারেট করে যা তথ্য জানতে চায় তথ্য দিয়ে সহযোগিতা করে। ",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Satisfied Client",
    image: "/testimonials/owner-08.jpg",
    tag: "সার্ভিস",
    quote:
      "আমার কাছে আনন্দ হাউজিং সোসাইটির এই সার্ভিসটা অনেক ভালো লাগছে কারণ আমার যে কমিটমেন্ট আমার সাথে উনারা দিয়েছিল সম্পূর্ণ পূরণ করছে  এবং আমার প্লট আমাকে বুঝিয়ে দিছে এবং আমি বাউন্ডারি করে বুঝে নিছি। ",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Plot Handover Completed",
    image: "/testimonials/owner-09.jpg",
    tag: "হস্তান্তর",
    quote:
      "আনন্দ হাউজিং থেকে আমি সমস্ত কাগজপত্রসহ আমার প্লট বুঝে নিয়েছি। তাদের সহযোগিতা ও সার্ভিস আমার কাছে ভালো লেগেছে।",
  },
  {
    name: "সম্মানিত প্লট মালিক",
    role: "Document Verified Owner",
    image: "/testimonials/owner-10.jpg",
    tag: "ডকুমেন্ট",
    quote:
      "আমি 2012 দিকে প্লটটা কিনছি তখন এটা আপনার হল এক বিঘা জমির জন্য আমাকে ব্যয় করতে হইছে এক কোটি টাকার মত তো সেই হিসাবে পার কাটা ৮ লাখ ৭৫ করে পরে তো এখন শুনতেছেন বর্তমান এটার ভ্যালু নাকি 45 লাখ টাকা পার কাটা আছে। ",
  },
];

const GAP = 16;
const AUTOPLAY_MS = 4500;
const SWIPE_OFFSET_THRESHOLD = 50;
const SWIPE_VELOCITY_THRESHOLD = 320;
const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 260,
  damping: 32,
  mass: 0.9,
};

function getVisibleCount() {
  if (window.matchMedia("(min-width: 1024px)").matches) return 3;
  if (window.matchMedia("(min-width: 640px)").matches) return 2;
  return 1;
}

export default function TestimonialSection() {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [stride, setStride] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const prevIndexRef = useRef(0);
  const animationRef = useRef(null);

  const x = useMotionValue(0);
  const isInView = useInView(sectionRef, { amount: 0.2 });

  const maxIndex = Math.max(0, testimonials.length - visibleCount);
  const safeIndex = Math.min(index, maxIndex);

  const autoplayActive =
    !prefersReducedMotion &&
    !isHovered &&
    !isDragging &&
    !isFocused &&
    isInView &&
    isTabVisible &&
    stride > 0;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    const measure = () => {
      const nextVisible = getVisibleCount();
      const containerWidth = viewport.clientWidth;
      const nextStride = (containerWidth + GAP) / nextVisible;

      setVisibleCount(nextVisible);
      setStride(nextStride);
      setIndex((current) =>
        Math.min(current, Math.max(0, testimonials.length - nextVisible)),
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const animateTo = useCallback(
    (targetIdx) => {
      if (stride === 0) return;
      const targetX = -targetIdx * stride;
      animationRef.current?.stop();

      if (prefersReducedMotion) {
        x.set(targetX);
        return;
      }

      animationRef.current = animate(x, targetX, SPRING_TRANSITION);
    },
    [prefersReducedMotion, stride, x],
  );

  useEffect(() => {
    if (stride === 0) return undefined;
    const targetX = -safeIndex * stride;

    if (prevIndexRef.current !== safeIndex) {
      prevIndexRef.current = safeIndex;
      animateTo(safeIndex);
    } else {
      animationRef.current?.stop();
      x.set(targetX);
    }

    return () => animationRef.current?.stop();
  }, [animateTo, safeIndex, stride, x]);

  const move = useCallback(
    (step) => {
      setIndex((current) => {
        const clamped = Math.min(current, maxIndex);
        if (step > 0) return clamped >= maxIndex ? 0 : clamped + 1;
        return clamped <= 0 ? maxIndex : clamped - 1;
      });
    },
    [maxIndex],
  );

  useEffect(() => {
    if (!autoplayActive) return undefined;
    const timer = window.setTimeout(() => {
      move(1);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplayActive, safeIndex, move]);

  const handleDragStart = () => {
    animationRef.current?.stop();
    setIsDragging(true);
  };

  const handleDragEnd = (_, { offset, velocity }) => {
    setIsDragging(false);

    let nextIdx = safeIndex;
    if (
      offset.x < -SWIPE_OFFSET_THRESHOLD ||
      velocity.x < -SWIPE_VELOCITY_THRESHOLD
    ) {
      nextIdx = safeIndex >= maxIndex ? 0 : safeIndex + 1;
    } else if (
      offset.x > SWIPE_OFFSET_THRESHOLD ||
      velocity.x > SWIPE_VELOCITY_THRESHOLD
    ) {
      nextIdx = safeIndex <= 0 ? maxIndex : safeIndex - 1;
    }

    if (nextIdx === safeIndex) {
      animateTo(safeIndex);
    } else {
      setIndex(nextIdx);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  };

  const arrow =
    "grid h-11 w-11 place-items-center rounded-full border border-gray-300 bg-white text-secondary transition-colors duration-500 hover:border-primary hover:bg-primary hover:text-white";

  return (
    <section ref={sectionRef} className="bg-off_white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <SectionBadge label="প্লট মালিকদের মতামত" icon={FaQuoteLeft} />
          <h2 className="max-w-3xl text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            প্লট মালিকদের আস্থা, প্রতিশ্রুতির প্রমাণ
          </h2>
          <div className="mt-6 h-[2px] w-24 bg-primary" />
          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            সম্মানিত প্লট মালিকদের বাস্তব অভিজ্ঞতা আমাদের স্বচ্ছতা, কমিটমেন্ট এবং
            দায়িত্বশীল সেবার পরিচয় বহন করে।
          </p>
        </div>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="প্লট মালিকদের মতামত"
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={(e) => {
            if (e.target.matches?.(":focus-visible")) {
              setIsFocused(true);
            }
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsFocused(false);
            }
          }}
        >
          <div className="mb-3 mt-10 flex justify-end gap-2" lang="en">
            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              className={arrow}
              onClick={() => move(-1)}
              aria-label="Previous testimonial"
              aria-controls="owner-testimonials"
            >
              <FaChevronLeft aria-hidden="true" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={prefersReducedMotion ? undefined : { scale: 1.06 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              className={arrow}
              onClick={() => move(1)}
              aria-label="Next testimonial"
              aria-controls="owner-testimonials"
            >
              <FaChevronRight aria-hidden="true" />
            </motion.button>
          </div>

          <div ref={viewportRef} className="-my-1 overflow-hidden py-1">
            <motion.ul
              id="owner-testimonials"
              style={{ x, touchAction: "pan-y" }}
              drag={prefersReducedMotion || stride === 0 ? false : "x"}
              dragConstraints={{ left: -maxIndex * stride, right: 0 }}
              dragElastic={0.18}
              dragMomentum={false}
              dragDirectionLock
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              className="flex cursor-grab select-none items-stretch gap-4 active:cursor-grabbing"
            >
              {testimonials.map((item) => (
                <li
                  key={item.image}
                  className="w-full shrink-0 sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]"
                >
                  <article className="group flex h-full flex-col rounded-lg border border-gray-200 bg-white p-4 transition-shadow duration-300 hover:shadow-md">
                    <div className="relative h-64 overflow-hidden rounded-lg bg-slate-200">
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 380px"
                        draggable={false}
                        className="pointer-events-none select-none object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute left-4 top-4 rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-off_white">
                        {item.tag}
                      </span>
                    </div>
                    <div className="px-2 pb-3 pt-5">
                      <h3 className="text-lg font-bold text-gray-900">
                        {item.name}
                      </h3>
                      <p
                        lang="en"
                        className="mt-1 text-sm font-medium text-slate-600"
                      >
                        {item.role}
                      </p>
                      <p className="mt-5 text-[15px] leading-8 text-slate-700">
                        “{item.quote}”
                      </p>
                    </div>
                  </article>
                </li>
              ))}
            </motion.ul>
          </div>
        </div>
      </div>
    </section>
  );
}

