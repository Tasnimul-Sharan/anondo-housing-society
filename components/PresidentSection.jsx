import { useState } from "react";
import Image from "next/image";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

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

export default function PresidentSection() {
  const [index, setIndex] = useState(0);
  const control = "grid h-11 w-11 place-items-center rounded-full border border-gray-300 bg-white text-secondary hover:bg-gray-100";

  function move(step) {
    setIndex((current) => (current + step + images.length) % images.length);
  }

  return (
    <section className="mx-auto mt-10 w-full max-w-4xl px-5">
      <div className="text-center">
        <h2 className="mb-3 text-4xl font-extrabold">প্রশংসাপত্র</h2>
        <div className="mx-auto mb-8 mt-4 h-[3px] w-20 bg-primary" />
        <p className="text-gray-700">
          আনন্দ হাউজিং সোসাইটির বিশ্বাসযোগ্য উন্নয়ন, ব্যবস্থাপনা এবং নিয়মিত পেশাদার অভিজ্ঞ ব্যাক্তিদের নিয়ে গঠিত।
        </p>
      </div>
      <div className="relative mt-8 aspect-[3/2] overflow-hidden rounded-lg bg-gray-100">
        <Image src={images[index]} alt={`প্লট হস্তান্তরের ছবি ${index + 1}`} fill sizes="(max-width: 896px) 92vw, 856px" className="object-contain" />
      </div>
      <div lang="en" className="mt-3 flex items-center justify-center gap-4">
        <button type="button" className={control} onClick={() => move(-1)} aria-label="Previous handover photo"><FaChevronLeft aria-hidden="true" /></button>
        <span aria-live="polite" className="min-w-16 text-center text-sm tabular-nums text-gray-700">{index + 1} / {images.length}</span>
        <button type="button" className={control} onClick={() => move(1)} aria-label="Next handover photo"><FaChevronRight aria-hidden="true" /></button>
      </div>
    </section>
  );
}
