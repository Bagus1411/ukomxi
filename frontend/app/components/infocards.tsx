// components/infocards.tsx
"use client";
import Link from "next/link";

export default function InfoCards() {
  const cards = [
    {
      href: "/fitment",
      img: "/images/fitment.jpg",
      title: "SIZING DAN FITMENT",
      subtitle: "Belajar Cara Fitting Helm Anda",
    },
    {
      href: "/riders",
      img: "/images/sponsored.jpg",
      title: "Riders Tersponsor",
      subtitle: "Lihat Lebih Lanjut",
    },
    {
      href: "/pfs",
      img: "/images/pfs.jpg",
      title: "PERSONAL FITTING SYSTEM",
      subtitle: "Ambatukam",
    },
  ];

  return (
    <div className="max-w-8xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
      {cards.map((c, i) => (
        <Link key={i} href={c.href} className="group">
          <div className="rounded-lg overflow-hidden shadow-lg bg-white">
            <div className="relative">
              {/* gunakan <img> sehingga path public mudah dicek */}
              <img
                src={c.img}
                alt={c.title}
                className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>

            <div className="p-6 text-center">
              <h3 className="text-lg font-bold mb-2 uppercase">{c.title}</h3>
              <p className="text-blue-600">{c.subtitle}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
