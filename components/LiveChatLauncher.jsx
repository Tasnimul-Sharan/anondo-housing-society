import { useEffect, useState } from "react";
import Link from "next/link";
import { FaComment } from "react-icons/fa";

export default function LiveChatLauncher() {
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (status !== "loading") return;
    let active = true;

    function ready() {
      if (!active) return;
      window.tidioChatApi.open();
      setStatus("ready");
    }

    if (window.tidioChatApi?.getStatus()) {
      ready();
      return;
    }
    if (window.tidioChatApi) window.tidioChatApi.on("ready", ready);
    else document.addEventListener("tidioChat-ready", ready, { once: true });

    if (!document.getElementById("anondo-chat-script")) {
      const script = document.createElement("script");
      script.id = "anondo-chat-script";
      script.src = "https://code.tidio.co/ajdkwkyf6xekmj1gsudb5gljmvuswyyc.js";
      script.async = true;
      script.onerror = () => {
        script.remove();
        if (active) setStatus("unavailable");
      };
      document.body.append(script);
    }
    const timeout = setTimeout(() => setStatus("unavailable"), 8000);
    return () => {
      active = false;
      clearTimeout(timeout);
      document.removeEventListener("tidioChat-ready", ready);
    };
  }, [status]);

  if (status === "ready") return null;
  const position = "fixed bottom-5 right-5 z-40 rounded-full bg-primary text-off_white shadow-lg transition-all transform duration-500 hover:scale-105 hover:bg-orange-500 sm:bottom-8 sm:right-8";
  if (status === "unavailable") {
    return <Link lang="en" prefetch={false} href="/contact" className={position + " flex min-h-12 items-center px-4 text-sm font-semibold"}>Contact us</Link>;
  }
  return (
    <button type="button" lang="en" aria-label={status === "loading" ? "Opening live chat" : "Open live chat"}
      title="Open live chat" disabled={status === "loading"} onClick={() => setStatus("loading")}
      className={position + " grid h-12 w-12 place-items-center"}>
      <FaComment aria-hidden="true" />
    </button>
  );
}
