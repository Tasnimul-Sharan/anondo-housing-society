"use client";

import { FaCalendarAlt, FaExternalLinkAlt } from "react-icons/fa";
import SectionBadge from "./SectionBadge";
import VideoPreview from "./VideoPreview";

export default function AGMDocumentary() {
  return (
    <section className="relative overflow-hidden bg-[#F9F9F9] py-24 md:py-28">
      <div className="absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute bottom-[-160px] left-[-120px] h-[420px] w-[420px] rounded-full bg-secondary/15 blur-[110px]" />
        <div className="absolute right-[-140px] top-1/3 h-[420px] w-[420px] rounded-full bg-tertiary/10 blur-[110px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.04)_1px,transparent_1px)] bg-[size:70px_70px] opacity-30" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-4xl text-center">
          <SectionBadge label="এজিএম ২০২৬ ডকুমেন্টারি" icon={FaCalendarAlt} />

          <h2 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] text-gray-950 md:text-5xl lg:text-6xl">
            বার্ষিক সাধারণ সভার{" "}
            <span className="text-[#a84a08]">
              বিশেষ মুহূর্ত
            </span>
          </h2>

          <div className="mx-auto mt-6 flex w-full max-w-xs items-center justify-center gap-3">
            <span className="h-[3px] flex-1 bg-primary" />
          </div>

          <p className="mx-auto mt-7 max-w-3xl text-base leading-8 text-gray-600 md:text-lg">
            আনন্দ হাউজিং সোসাইটির এজিএম ২০২৬ ডকুমেন্টারির মাধ্যমে দেখুন স্মরণীয়
            মুহূর্ত, অনুপ্রেরণামূলক বক্তব্য, ভবিষ্যৎ পরিকল্পনা, অর্জন এবং
            সাফল্যের গল্প।
          </p>
        </div>
        <div className="relative mx-auto mt-16 max-w-6xl">
          <div className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/70 bg-white px-5 py-2 text-xs font-bold uppercase tracking-[0.25em] text-gray-700 shadow-lg">
            Official Documentary
          </div>
          <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-r from-primary/25 via-secondary/20 to-tertiary/20 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2.2rem] border border-white/80 bg-white/85 p-3 shadow-[0_30px_90px_rgba(15,23,42,0.18)] backdrop-blur-2xl">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-950">
              <VideoPreview videoId="XtCLHvVdrto" title="AGM 2026 Documentary" poster="/agm/agm-01.jpg" />
            </div>
            <div className="flex justify-end pt-3">
              <a
                href="https://youtu.be/XtCLHvVdrto?si=gE4dGadsEgC7ydv5"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-bold text-off_white transition-all transform duration-500 hover:-translate-y-0.5 hover:bg-secondary hover:text-white"
              >
                Watch Video on YouTube
                <FaExternalLinkAlt aria-hidden="true" className="text-xs" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
