"use client";

import {
  FaFacebookF,
  FaLinkedinIn,
  FaYoutube,
  FaInstagram,
} from "react-icons/fa";
import { HiOutlineMail } from "react-icons/hi";
import { FiPhoneCall } from "react-icons/fi";
import { PiMapPinBold } from "react-icons/pi";
import Image from "next/image";
import Link from "next/link";
import { FaXTwitter } from "react-icons/fa6";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Project", href: "/projects" },
  { label: "Terms and Conditions", href: "/terms-and-conditions" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

export default function Footer() {
  return (
    <footer lang="en" className="bg-secondary text-white pt-20 pb-6">
      <div className="custom-container mx-auto px-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-12">
        <div>
          <Image
            src="/Anondo-Housing-Logo.png"
            alt="Logo"
            width={200}
            height={180}
            className="mb-6 h-[180px] w-[200px] object-contain"
          />
          <p className="text-sm leading-relaxed mb-6">
            Anondo Housing Society is a project of Anondo Family Welfare
            Multipurpose Co-operative Society, located in Purbachal new town.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-4 relative inline-block">
            Office Address
            <span className="block w-12 h-[3px] bg-primary mt-1"></span>
          </h2>

          <ul className="space-y-2 text-sm mb-6">
            <li>Printers Building</li>
            <li>11–14th Floor, 5 Rajuk Avenue</li>
            <li>Motijheel, Dhaka-1000</li>
            <li>Bangladesh</li>
          </ul>

          <h2 className="text-xl font-semibold mb-4 relative inline-block">
            Project Address
            <span className="block w-12 h-[3px] bg-primary mt-1"></span>
          </h2>

          <ul className="space-y-2 text-sm">
            <li>Anondo Housing Society</li>
            <li>Purbachal New Town</li>
            <li>Rupganj, Narayanganj</li>
            <li>Bangladesh</li>
          </ul>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-4 relative inline-block">
            Quick-link
            <span className="block w-12 h-[3px] bg-primary mt-1"></span>
          </h2>

          <ul className="space-y-2 text-sm">
            {quickLinks.map((item) => (
              <li key={item.href} className="relative group w-fit">
                <Link
                  href={item.href}
                  prefetch={false}
                  className="inline-flex min-h-8 items-center transition-colors hover:underline"
                >
                  {item.label}
                </Link>
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-primary transition-all duration-500 group-hover:w-full"></span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4 relative inline-block">
            Get in Touch
            <span className="block w-12 h-[3px] bg-primary mt-1"></span>
          </h2>

          <div className="space-y-4 text-sm">
            <p className="flex items-start gap-3">
              <PiMapPinBold size={30} className="text-primary" />
              Printers Building, 11–14th Floor, 5 Rajuk Avenue, Motijheel, 1000
              Dhaka
            </p>

            <p className="flex items-center gap-3">
              <FiPhoneCall size={20} className="text-primary" />
              <a href="tel:+8801331115500" className="hover:underline">+880 1331-115500</a>
            </p>

            <p className="flex items-center gap-3">
              <HiOutlineMail size={20} className="text-primary shrink-0" />
              <a href="mailto:info.anondohousing@gmail.com" className="min-w-0 break-words hover:underline">info.anondohousing@gmail.com</a>
            </p>
          </div>

          {/* Social Icons */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <SocialIcon
              icon={<FaFacebookF />}
              label="Facebook"
              href="https://www.facebook.com/AnondoHousing"
            />
            <SocialIcon
              icon={<FaXTwitter />}
              label="X"
              href="https://twitter.com/AnondoPolice"
            />
            <SocialIcon
              icon={<FaLinkedinIn />}
              label="LinkedIn"
              href="https://www.linkedin.com/company/anondo-housing-society"
            />
            <SocialIcon
              icon={<FaYoutube />}
              label="YouTube"
              href="https://www.youtube.com/@AnondoHousingSocietyOfficial"
            />
            <SocialIcon
              icon={<FaInstagram />}
              label="Instagram"
              href="https://www.instagram.com/aphs_bd/"
            />
          </div>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="border-t border-white/20 mt-10 pt-4 text-center text-sm">
        Copyright © {new Date().getFullYear()}{" "}
        <span className="font-semibold text-white">
          Anondo Housing Society
        </span>
        . All rights reserved.
      </div>
    </footer>
  );
}

/* Small Reusable Icon Component */
function SocialIcon({ icon, href, label }) {
  return (
    <Link
      href={href}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
      className="w-11 h-11 rounded-full border border-white flex items-center justify-center hover:bg-blue-900 transition-all transform duration-500 hover:scale-105"
    >
      {icon}
    </Link>
  );
}
