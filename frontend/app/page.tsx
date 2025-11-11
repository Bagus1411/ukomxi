import Navbar from "./components/navbar";
import Hero from "./components/hero";
import ProductHighlight from "./components/producthighlight";
import VisorHighlight from "./components/visorhighlight";
import InfoCards from "./components/infocards";
import Footer from "./components/footer";
import AboutSection from "./components/about";

export default function HomePage() {
  return (
    <main className="bg-black text-white min-h-screen font-sans overflow-x-hidden">
      <Navbar />
      <Hero />

      <section className="bg-white text-black">
        <div className="container mx-auto px-6 py-12 pb-20">
          <AboutSection />
        </div>
      </section>
    
      {/* Product area (ProductHighlight menyertakan All Helmets CTA di bawahnya) */}
      <section className="bg-white text-black">
        <div className="container mx-auto px-6 py-12 pb-4">
          <ProductHighlight />
        </div>
      </section>

      {/* visor highlight area (fitment / sponsored / pfs) */}
      <section className="bg-white text-black py-12 pb-4">
        <div className="container mx-auto px-6">
          <VisorHighlight />
        </div>
      </section>

      {/* Info cards area (fitment / sponsored / pfs) */}
      <section className="bg-white text-black py-32 pt-0">
        <div className="container mx-auto px-6">
          <InfoCards />
        </div>
      </section>

      <Footer />
    </main>
  );
}
