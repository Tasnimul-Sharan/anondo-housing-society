import { useEffect, useId, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { FaArrowLeft, FaArrowRight, FaHome } from "react-icons/fa";
import slider1 from "@/public/slider/slider1.jpg";
import slider2 from "@/public/slider/slider2.jpg";
import slider3 from "@/public/slider/slider3.jpg";

const sliderData = [
  {
    subtitle: "আনন্দ হাউজিং সোসাইটি",
    title: "অনেকেই বাড়ির কাজে হাত দিয়েছেন, আপনি রেডি তো?",
    description: `
পূর্বাচল ৩০০ ফুট হাইওয়ে থেকে মাত্র ২ মিনিটের হাঁটার পথ।
বাউন্ডারি করা রেডি প্লট, ইতোমধ্যে নির্মিত অভ্যন্তরীন সড়ক,
বিদ্যুৎ সংযোগ সুবিধাসহ এখনই বাড়ি করে বসবাস করার উপযোগী।
`,
    image: slider1,
    buttons: [
      { text: "আমাদের প্রকল্প", link: "/about", variant: "primary" },
      { text: "যোগাযোগ করুন", link: "/contact", variant: "outline" },
    ],
  },
  {
    subtitle: "আনন্দ হাউজিং সোসাইটি",
    title: "পূর্বাচল হাইওয়ের সবচেয়ে কাছের প্রকল্প, দ্রুত উন্নয়নে অতুলনীয়।",
    description: `
এককালীন ও সুদমুক্ত সহজ কিস্তিতে প্লট বরাদ্দের জন্য আবেদন
গ্রহণ করা হচ্ছে।
`,
    image: slider2,
    buttons: [
      { text: "আমাদের প্রকল্প", link: "/about", variant: "primary" },
      { text: "যোগাযোগ করুন", link: "/contact", variant: "outline" },
    ],
  },
  {
    subtitle: "আনন্দ হাউজিং সোসাইটি",
    title: "বিদ্যুৎ সংযোগ সুবিধাসহ এখনই বাড়ি করে বসবাস উপযোগী।",
    description: `
এখন আর স্বপ্ন নয়, বাস্তব পুরোটাই!
বিস্তারিত জানতে ও প্রকল্প পরিদর্শন করতে যোগাযোগ করুন!
`,
    image: slider3,
    buttons: [
      { text: "আমাদের প্রকল্প", link: "/about", variant: "primary" },
      { text: "যোগাযোগ করুন", link: "/contact", variant: "outline" },
    ],
  },
];

export default function LandingPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [hovered, setHovered] = useState(false);
  const slideId = useId();
  const slide = sliderData[activeIndex];

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAutoRotate(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!autoRotate || hovered) return;
    const timer = setTimeout(() => setActiveIndex((index) => (index + 1) % sliderData.length), 7000);
    return () => clearTimeout(timer);
  }, [activeIndex, hovered, autoRotate]);

  function move(step) {
    setAutoRotate(false);
    setActiveIndex((index) => (index + step + sliderData.length) % sliderData.length);
  }

  const control = "grid h-11 w-11 place-items-center rounded-full border-2 border-primary bg-slate-950/65 text-white transition-all transform duration-500 hover:scale-105 hover:bg-primary hover:text-off_white";

  return (
    <section
      lang="bn"
      aria-label="প্রকল্পের ছবি ও তথ্য"
      className="relative isolate grid min-h-[480px] w-full place-items-center overflow-hidden bg-slate-900 text-white md:min-h-[clamp(480px,calc(100svh-128px),640px)] xl:min-h-[clamp(500px,calc(100svh-176px),700px)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setAutoRotate(false);
      }}
    >
      <Head>
        <link rel="preload" as="image" type="image/jpeg" href={slider1.src} fetchPriority="high" />
      </Head>
      <div key={activeIndex} className="absolute inset-0 -z-20 hero-image-motion">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.image.src} width={slide.image.width} height={slide.image.height}
          fetchPriority={activeIndex === 0 ? "high" : "auto"} alt=""
          className="h-full w-full object-cover object-[center_58%]" />
      </div>
      <div className="hero-photo-shade absolute inset-0 -z-10" />
      <div id={slideId} aria-live={autoRotate ? "off" : "polite"} className="w-full">
        <div key={activeIndex} className="hero-copy-motion flex flex-col items-center gap-4 px-5 pb-24 pt-9 text-center md:px-10 lg:px-24 lg:py-12">
        <p className="inline-flex items-center gap-3 rounded-full border border-primary bg-slate-950/80 px-4 py-1 text-base font-semibold text-[#ffc185] sm:text-lg">
          <FaHome aria-hidden="true" /> {slide.subtitle}
        </p>
        <h1 className="hero-photo-text max-w-4xl break-words text-balance text-3xl font-semibold leading-tight sm:text-4xl lg:text-6xl">
          {slide.title}
        </h1>
        <p className="hero-photo-text mt-2 max-w-2xl text-base leading-relaxed text-white md:text-lg">{slide.description}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3 sm:gap-4">
          {slide.buttons.map((button) => (
            <Link key={button.link} href={button.link} prefetch={false}
              className={`inline-flex min-h-11 items-center justify-center rounded border px-5 py-2 text-sm font-bold transition-all transform duration-500 hover:-translate-y-0.5 sm:text-base ${
                button.variant === "primary"
                  ? "border-primary bg-primary text-off_white hover:border-secondary hover:bg-secondary hover:text-white"
                  : "border-primary bg-slate-950/80 text-[#ffc185] hover:bg-primary hover:text-off_white"
              }`}
            >
              {button.text}
            </Link>
          ))}
        </div>
        </div>
      </div>
      <div lang="en" className="pointer-events-none absolute inset-0">
        <button type="button" className={control + " pointer-events-auto absolute bottom-5 right-[calc(50%+0.375rem)] lg:bottom-auto lg:left-6 lg:right-auto lg:top-1/2 lg:-translate-y-1/2"} aria-label="Previous slide" aria-controls={slideId} onClick={() => move(-1)}><FaArrowLeft aria-hidden="true" /></button>
        <button type="button" className={control + " pointer-events-auto absolute bottom-5 left-[calc(50%+0.375rem)] lg:bottom-auto lg:left-auto lg:right-6 lg:top-1/2 lg:-translate-y-1/2"} aria-label="Next slide" aria-controls={slideId} onClick={() => move(1)}><FaArrowRight aria-hidden="true" /></button>
      </div>
    </section>
  );
}
