import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Fuel as Engine, Car, Sofa } from "lucide-react";

const CARD_DATA = [
  {
    title: "Used OEM Engines",
    description: "Tested compression and leak-down checked with 6-month warranty.",
    image: "/cardmpageengine.jpg",
    icon: Engine,
    color: "bg-orange-500",
    href: "/used-engines",
  },
  {
    title: "Used Transmissions",
    description: "Bench-shifted automatic & manual assemblies with torque converter.",
    image: "/cardcarpartsmpage.jpg",
    icon: Car,
    color: "bg-purple-600",
    href: "/used-transmissions",
  },
  {
    title: "Auto Body Parts",
    description: "Bumpers, fenders, hoods, and doors from collision-free donor cars.",
    image: "/mainpage2.jpg",
    icon: Car,
    color: "bg-blue-500",
    href: "/used-body-parts",
  },
  {
    title: "Interior Components",
    description: "Power seats, instrument clusters, and console assemblies.",
    image: "/cardinteriormpage.jpg",
    icon: Sofa,
    color: "bg-emerald-500",
    href: "/used-interior-parts",
  },
];

export const CarPartsCardsSection = () => {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
          Commercial Used Auto Parts Categories
        </h2>
        <p className="mt-2 text-gray-600 max-w-2xl mx-auto text-sm sm:text-base">
          Certified recycled OEM components backed by our standard 6-month warranty and insured nationwide freight.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
        {CARD_DATA.map((card) => {
          const IconComponent = card.icon;
          return (
            <Link
              href={card.href}
              key={card.title}
              className="group relative bg-white rounded-xl shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden border border-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-slate-100">
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
                <div className={`${card.color} absolute top-3 left-3 p-2 rounded-full text-white shadow`}>
                  <IconComponent className="h-5 w-5" />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 leading-tight mb-2 group-hover:text-blue-700 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{card.description}</p>
                </div>
                <div className="mt-4 flex items-center text-sm font-semibold text-blue-700 group-hover:text-blue-900">
                  Explore
                  <ChevronRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
