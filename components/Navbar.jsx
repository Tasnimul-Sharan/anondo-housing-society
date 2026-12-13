import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiClock, FiPhoneCall, FiMail, FiChevronDown } from "react-icons/fi";
import { HiOutlineMenu, HiOutlineX } from "react-icons/hi";
import { FaFacebookF, FaLinkedinIn, FaInstagram, FaYoutube } from "react-icons/fa";

const menuItems = [
  { name: "Home", path: "/" },
  { name: "About Us", path: "/about" },
  { name: "Projects", path: "/projects" },
  { name: "Notice", path: "/notice" },
  {
    name: "Corporate",
    path: "#",
    submenu: [
      { name: "Payment Procedures", path: "/payment-procedures" },
      { name: "Terms And Condition", path: "/terms-and-conditions" },
      { name: "Project Lottery Policy", path: "/project-lottery-policy" },
    ],
  },
  { name: "Career", path: "/career-opportunities" },
  { name: "Form", path: "/form" },
  { name: "Gallery", path: "/gallery" },
  { name: "Testimonials", path: "/testimonials" },
];

const socials = [
  ["Facebook", "https://facebook.com/AnondoHousing", FaFacebookF],
  ["LinkedIn", "https://linkedin.com/company/anondo-housing-society", FaLinkedinIn],
  ["Instagram", "https://instagram.com/aphs_bd/", FaInstagram],
  ["YouTube", "https://youtube.com/@AnondoHousingSocietyOfficial", FaYoutube],
];

const menuUnderline = "pointer-events-none absolute inset-x-0 bottom-1 h-0.5 origin-left scale-x-0 bg-primary motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-x-100 group-focus-within:scale-x-100";

function SocialLinks() {
  return (
    <div className="flex items-center gap-1 lg:gap-2">
      {socials.map(([label, href, Icon]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
          className="grid h-9 w-9 place-items-center rounded text-lg transition-all transform duration-500 hover:bg-black/15">
          <Icon aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState("");
  const [translationFailed, setTranslationFailed] = useState(false);
  const [languageRequested, setLanguageRequested] = useState(false);

  useEffect(() => {
    if (!languageRequested) return;
    const element = document.getElementById("google_translate_element");
    function translate() {
      const combo = element.querySelector(".goog-te-combo");
      if (!combo) return false;
      const next = language || "en";
      if (combo.value !== next) {
        combo.value = next;
        combo.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return true;
    }

    if (translate()) return;
    const observer = new MutationObserver(() => {
      if (translate()) {
        setTranslationFailed(false);
        observer.disconnect();
        clearTimeout(timeout);
      }
    });
    const timeout = setTimeout(() => {
      observer.disconnect();
      setTranslationFailed(true);
    }, 8000);
    observer.observe(element, { childList: true, subtree: true });

    if (!document.getElementById("anondo-translate-script")) {
      window.anondoTranslateInit = () => {
        new window.google.translate.TranslateElement(
          { pageLanguage: "en", includedLanguages: "en,bn", autoDisplay: false },
          "google_translate_element",
        );
      };
      const script = document.createElement("script");
      script.id = "anondo-translate-script";
      script.src = "https://translate.google.com/translate_a/element.js?cb=anondoTranslateInit";
      script.async = true;
      script.onerror = () => { script.remove(); setTranslationFailed(true); };
      document.body.append(script);
    }

    return () => { observer.disconnect(); clearTimeout(timeout); };
  }, [language, languageRequested]);

  function changeLanguage(event) {
    setTranslationFailed(false);
    setLanguage(event.target.value);
    setLanguageRequested(true);
  }

  const selector = (className) => (
    <select aria-label="Website language" value={language} onChange={changeLanguage}
      className={className + " min-h-9 rounded border border-gray-300 bg-white px-2 text-sm text-gray-950"}>
      <option value="">ভাষা বেছে নিন</option>
      <option value="en">English</option>
      <option value="bn">Bangla</option>
    </select>
  );

  return (
    <header className="sticky top-0 z-50 w-full bg-white lg:-top-12 xl:-top-[66px]" lang="en">
      <div className="hidden h-12 bg-secondary text-white lg:block xl:h-[66px]">
        <div className="custom-container mx-auto flex h-full items-center justify-between gap-3 whitespace-nowrap text-sm xl:text-base">
          <div className="flex items-center gap-3 xl:gap-6">
            <a className="inline-flex min-h-9 items-center gap-2" href="tel:+8801331115500"><FiPhoneCall aria-hidden="true" /> +880 1331-115500</a>
            <span className="h-4 w-px bg-white/30" aria-hidden="true" />
            <a className="inline-flex min-h-9 items-center gap-2" href="mailto:info.anondohousing@gmail.com"><FiMail aria-hidden="true" /> info.anondohousing@gmail.com</a>
            <span className="h-4 w-px bg-white/30" aria-hidden="true" />
            <span className="inline-flex items-center gap-2"><FiClock aria-hidden="true" /> Sat – Thu · 10 AM – 6 PM</span>
          </div>
          <div className="flex items-center gap-3"><SocialLinks />{selector("")}</div>
        </div>
      </div>

      <div className="border-b bg-white">
        <div className="custom-container mx-auto flex min-h-[94px] items-center justify-between gap-3 xl:min-h-[98px]">
          <Link href="/" prefetch={false} className="relative block h-[90px] w-[150px] shrink-0">
            <Image src="/Anondo-Housing-Logo.png" alt="Anondo Housing Society home" fill sizes="150px" className="object-contain" />
          </Link>
          <nav className="hidden lg:block" aria-label="Main navigation">
            <ul className="flex items-center gap-3 text-sm font-semibold xl:gap-7 xl:text-base 2xl:gap-8">
              {menuItems.map((item) => (
                <li key={item.name}>
                  {item.submenu ? (
                    <details className="relative group"
                      onPointerEnter={(event) => { if (event.pointerType === "mouse") event.currentTarget.open = true; }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === "mouse" && !event.currentTarget.querySelector("ul")?.contains(document.activeElement)) event.currentTarget.open = false;
                      }}
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(":hover")) event.currentTarget.open = false;
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Escape" || !event.currentTarget.open) return;
                        event.currentTarget.open = false;
                        event.currentTarget.querySelector("summary")?.focus();
                      }}>
                      <summary onClick={(event) => {
                        if (event.nativeEvent.pointerType === "mouse" && event.currentTarget.parentElement.open) event.preventDefault();
                      }} className="relative flex min-h-10 cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden">
                        {item.name}
                        <span aria-hidden="true" className={menuUnderline + " group-open:scale-x-100"} />
                      </summary>
                      <ul className="absolute left-0 top-full z-50 w-60 rounded-lg border bg-white p-2 shadow-lg">
                        {item.submenu.map((sub) => <li key={sub.path}><Link href={sub.path} prefetch={false} onClick={(event) => { event.currentTarget.closest("details").open = false; }} className="block rounded px-3 py-3 transition-colors duration-500 hover:bg-primary/15">{sub.name}</Link></li>)}
                      </ul>
                    </details>
                  ) : (
                    <Link href={item.path} prefetch={false} className="group relative inline-flex min-h-10 items-center">
                      {item.name}
                      <span aria-hidden="true" className={menuUnderline} />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <Link href="/contact" prefetch={false} className="hidden min-h-10 shrink-0 items-center rounded bg-primary px-4 font-bold text-off_white transition-all transform duration-500 hover:-translate-y-0.5 hover:bg-secondary hover:text-white lg:inline-flex xl:px-6">Contact Us</Link>
          <button type="button" aria-label={menuOpen ? "Close main menu" : "Open main menu"} aria-expanded={menuOpen}
            aria-controls="mobile-main-menu" className="grid h-11 w-11 place-items-center text-3xl text-primary lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <HiOutlineX aria-hidden="true" /> : <HiOutlineMenu aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav id="mobile-main-menu" aria-label="Mobile navigation" hidden={!menuOpen} data-lenis-prevent
        className="main-menu-enter absolute inset-x-0 top-full h-[calc(100dvh-94px)] overflow-y-auto overscroll-contain border-b bg-white px-8 py-5 shadow-xl lg:hidden">
        <ul className="space-y-3 text-lg font-semibold">
          {menuItems.map((item) => (
            <li key={item.name}>
              {item.submenu ? (
                <details>
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2">{item.name}<FiChevronDown aria-hidden="true" /></summary>
                  <ul className="pl-4 font-medium">{item.submenu.map((sub) => <li key={sub.path}><Link href={sub.path} prefetch={false} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center">{sub.name}</Link></li>)}</ul>
                </details>
              ) : (
                <Link href={item.path} prefetch={false} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center">{item.name}</Link>
              )}
            </li>
          ))}
        </ul>
        <Link href="/contact" prefetch={false} onClick={() => setMenuOpen(false)} className="my-4 flex min-h-11 items-center justify-center rounded bg-primary px-5 font-bold text-off_white transition-all transform duration-500 hover:bg-secondary hover:text-white">Contact Us</Link>
        <div className="flex flex-wrap items-center gap-3 border-t pt-3"><SocialLinks />{selector("")}</div>
      </nav>
      {translationFailed && <p role="status" className="absolute right-4 top-full max-w-xs rounded border bg-white p-3 text-sm text-gray-900">Translation is temporarily unavailable.</p>}
      <div id="google_translate_element" hidden />
    </header>
  );
}
