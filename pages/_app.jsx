import "../styles/index.css";
import { useLenis } from "../Hooks/useLenis";
import Layout from "@/components/Layout";
import { Analytics } from "@vercel/analytics/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import LiveChatLauncher from "@/components/LiveChatLauncher";
function MyApp({ Component, pageProps }) {
  const { pathname } = useRouter();
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  useLenis(!Component.adminPage);
  useEffect(() => {
    document.documentElement.lang = pathname === "/" ? "bn" : "en";
  }, [pathname]);
  useEffect(() => {
    const host = window.location.hostname;
    setAnalyticsEnabled(Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV) ||
      host === "www.anondohousing.com" || host === "anondohousing.com" || host.endsWith(".vercel.app"));
  }, []);
  if (Component.adminPage) return <Component {...pageProps} />;
  return (
    <Layout>
      <Component {...pageProps} />
      <LiveChatLauncher />
      {analyticsEnabled && <Analytics />}
    </Layout>
  );
}
export default MyApp;
