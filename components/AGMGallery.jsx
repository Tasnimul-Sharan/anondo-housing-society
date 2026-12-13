"use client";
import { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { FiEye } from "react-icons/fi";
import SectionBadge from "./SectionBadge";
import { FaCalendar } from "react-icons/fa";

const Lightbox = dynamic(() => import("./AGMLightbox"), { ssr: false });

export default function AGMGallery() {
  const gallery = [
    { img: "/agm/agm-01.jpg", date: "11 April 2026" },
    { img: "/agm/agm-02.jpg", date: "11 April 2026" },
    { img: "/agm/agm-03.jpg", date: "11 April 2026" },
    { img: "/agm/agm-04.jpg", date: "11 April 2026" },
    { img: "/agm/agm-05.jpg", date: "11 April 2026" },
    { img: "/agm/agm-06.jpg", date: "11 April 2026" },
    { img: "/agm/agm-07.jpeg", date: "11 April 2026" },
    { img: "/agm/agm-08.jpeg", date: "11 April 2026" },
    { img: "/agm/agm-09.jpeg", date: "11 April 2026" },
    { img: "/agm/agm-10.jpg", date: "11 April 2026" },
    { img: "/agm/agm-11.jpg", date: "11 April 2026" },
    { img: "/agm/agm-12.jpg", date: "11 April 2026" },
    { img: "/agm/agm-13.jpg", date: "11 April 2026" },
    { img: "/agm/agm-14.jpg", date: "11 April 2026" },
    { img: "/agm/agm-15.jpeg", date: "11 April 2026" },
    { img: "/agm/agm-16.jpg", date: "11 April 2026" },
    { img: "/agm/agm-17.jpg", date: "11 April 2026" },
    { img: "/agm/agm-18.jpg", date: "11 April 2026" },
    { img: "/agm/agm-19.jpg", date: "11 April 2026" },
    { img: "/agm/agm-20.jpg", date: "11 April 2026" },
    { img: "/agm/agm-21.jpg", date: "11 April 2026" },
    { img: "/agm/agm-22.jpg", date: "11 April 2026" },
    { img: "/agm/agm-23.jpg", date: "11 April 2026" },
    // { img: "/agm/agm-24.jpg", date: "11 April 2026" },
    { img: "/agm/agm-25.jpg", date: "11 April 2026" },
    { img: "/agm/agm-26.jpg", date: "11 April 2026" },
    { img: "/agm/agm-27.jpg", date: "11 April 2026" },
    { img: "/agm/agm-28.jpg", date: "11 April 2026" },
  ];

  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleOpen = (idx) => {
    setCurrentIndex(idx);
    setIsOpen(true);
  };

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-0">
        <div className="mb-3 flex justify-center">
          <SectionBadge label="এজিএম ২০২৬ গ্যালারি" icon={FaCalendar} />
        </div>
        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-800 text-center">
          AGM 2026 – সফল আয়োজনের স্মরণীয় মুহূর্তসমূহ
        </h2>
        <div className="w-20 h-[3px] bg-primary mt-4 mb-8 mx-auto"></div>
        <div className="max-w-3xl mx-auto text-center text-gray-600 mb-10 leading-relaxed space-y-4">
          <p>
            গত ১১ এপ্রিল ২০২৬ তারিখে Anondo Housing Society-এর বার্ষিক সাধারণ
            সভা (AGM 2026) সফলভাবে সম্পন্ন হয়েছে। সম্মানিত সদস্যবৃন্দ, গ্রাহক,
            শুভানুধ্যায়ী এবং আমাদের টিমের আন্তরিক অংশগ্রহণে দিনটি হয়ে উঠেছিল
            সত্যিই অর্থবহ ও স্মরণীয়।
          </p>

          {/* <p>
            এই অ্যালবামে তুলে ধরা হয়েছে সেই বিশেষ আয়োজনের কিছু অনন্য মুহূর্ত—
            যেখানে ছিল একসাথে এগিয়ে যাওয়ার দৃঢ় অঙ্গীকার, ভবিষ্যৎ পরিকল্পনার
            রূপরেখা এবং আমাদের সম্মিলিত সাফল্যের গল্প।
          </p>

          <p>
            আপনাদের নিরবচ্ছিন্ন আস্থা, সমর্থন ও সহযোগিতাই আমাদের এগিয়ে চলার
            প্রধান অনুপ্রেরণা। একসাথে আমরা গড়ে তুলছি একটি নিরাপদ, সুশৃঙ্খল ও
            পরিকল্পিত আগামী।
          </p> */}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {gallery.map((item, idx) => (
            <button
              type="button"
              key={idx}
              lang="en"
              aria-label={`View Image ${idx + 1} from AGM 2026`}
              onClick={() => handleOpen(idx)}
              className="relative overflow-hidden rounded-xl shadow-sm group cursor-pointer"
            >
              <Image
                src={item.img}
                alt=""
                width={500}
                height={400}
                sizes="(min-width: 1280px) 302px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="w-full h-[220px] md:h-[240px] object-cover transition duration-500 group-hover:scale-105"
              />

              {/* Overlay Button */}
              <span className="absolute inset-x-0 bottom-0 flex justify-center p-4" aria-hidden="true">
                <span
                  className="opacity-90 md:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100
                  transition-all transform duration-500 bg-primary text-off_white hover:bg-secondary hover:text-white px-5 py-2 rounded-md flex items-center gap-2"
                >
                  <FiEye />
                  View Image
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Lightbox */}
        {isOpen && (
          <Lightbox
            open={isOpen}
            close={() => setIsOpen(false)}
            index={currentIndex}
            slides={gallery.map((g, index) => ({
              src: g.img,
              alt: `AGM 2026 image ${index + 1}`,
              title: `Date: ${g.date}`,
            }))}
          />
        )}
      </div>
    </section>
  );
}
