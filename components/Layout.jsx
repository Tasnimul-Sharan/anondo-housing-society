import Footer from "./Footer";
import Navbar from "./Navbar";
// import Navbar from "./Navbar";
import ScrollToTopButton from "./ScrollToTopButton";
export default function Layout({ children }) {
  return (
    <div className="flex flex-col min-h-screen">
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:bg-white focus:p-3" href="#main-content" lang="en">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
      <Footer />
      {/* <div className="fixed bottom-0 right-0 p-4 z-50">
        <ChatBot />
      </div> */}
      <ScrollToTopButton />
    </div>
  );
}
