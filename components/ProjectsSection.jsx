"use client";
import Link from "next/link";
import Image from "next/image";

export default function ProjectsSection() {
  const projects = [
    {
      img: "/prokolpo/prokolpo1.jpeg",
      title: "ফেইজ - ১",
      slug: "prokolpo-1",
    },
    {
      img: "/prokolpo/prokolpo2.jpeg",
      title: "ফেইজ - ২",
      slug: "prokolpo-2",
    },
    {
      img: "/prokolpo/prokolpo3.jpg",
      title: "ফেইজ - ৩",
      slug: "prokolpo-3",
    },
    {
      img: "/prokolpo/prokolpo4.jpg",
      title: "C & D Block",
      slug: "c-d-block",
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-0">
        <h2 className="text-4xl font-bold text-center mb-4">আমাদের প্রকল্প</h2>
        <div className="w-20 h-[3px] bg-primary mt-4 mb-8 mx-auto"></div>

        <p className="text-center max-w-3xl mx-auto text-gray-700 leading-relaxed mb-16">
          আনন্দ হাউজিং সোসাইটি তার ক্লায়েন্টদের মন জয় করার জন্য প্রতিটি
          প্রকল্পের সমস্ত দিকগুলিতে শ্রেষ্ঠত্বের জন্য প্রচেষ্টা করে।
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-left">
          {projects.map((item, index) => (
            <div key={index} className="group">
              <div className="relative h-[380px] overflow-hidden rounded-md bg-gray-100">
                <Image src={item.img} alt={item.title} fill fetchPriority="low" sizes="(max-width: 767px) 90vw, (max-width: 1280px) 30vw, 400px" className="object-cover" />
              </div>

              <Link href={`/prokolpo/${item.slug}`} prefetch={false} className="mt-6 inline-flex min-h-11 items-center rounded bg-primary px-8 py-3 font-semibold text-off_white shadow-md transition-all transform duration-500 hover:-translate-y-0.5 hover:bg-secondary hover:text-white">
                  {item.title}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
