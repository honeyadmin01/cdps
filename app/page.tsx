import Logo from "@/components/Logo";
import JsonLd from "@/components/JsonLd";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import ForWho from "@/components/landing/ForWho";
import HowItWorks from "@/components/landing/HowItWorks";
import DemoPreview from "@/components/landing/DemoPreview";
import Pricing from "@/components/landing/Pricing";
import FAQ from "@/components/landing/FAQ";
import Footer from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <>
      <JsonLd />
      <nav aria-label="Navigasi utama" className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" aria-label="CDPS - Beranda">
            <Logo size="sm" />
          </a>
          <div className="flex items-center gap-3 sm:gap-6">
            <a href="#fitur" className="hidden text-sm font-medium text-gray-600 transition-colors hover:text-primary sm:block">Fitur</a>
            <a href="#cara-kerja" className="hidden text-sm font-medium text-gray-600 transition-colors hover:text-primary md:block">Cara Kerja</a>
            <a href="#harga" className="hidden text-sm font-medium text-gray-600 transition-colors hover:text-primary sm:block">Harga</a>
            <a href="/kontak" className="hidden text-sm font-medium text-gray-600 transition-colors hover:text-primary md:block">Kontak</a>
            <a
              href="/demo"
              className="rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-light sm:px-5 sm:text-sm"
            >
              Lihat Demo
            </a>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <div>
          <Hero />
          <DemoPreview />
          <Features />
          <ForWho />
          <HowItWorks />
          <Pricing />
          <FAQ />
        </div>
      </main>

      <Footer />
    </>
  );
}
