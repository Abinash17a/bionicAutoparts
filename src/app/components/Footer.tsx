import React from "react";
import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#023047] text-white">
      {/* Trust/Payment/Delivery Image Section */}
      <div className="bg-gray-100 py-4 md:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Image
            src="/new-trust-payment-delivery.png"
            alt="Trusted Shopping, Payment Options, Delivery Partners"
            width={1200}
            height={100}
            sizes="(max-width: 768px) 100vw, 1200px"
            className="w-full h-auto object-contain"
            loading="lazy"
          />
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-12">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-6 gap-4 md:gap-6 lg:gap-8">

          {/* Company Info */}
          <div className="col-span-2 lg:col-span-2">
            <div className="flex items-center mb-4 md:mb-6">
              <Image
                src="/logo1.png"
                alt="USA Used Auto Parts Logo"
                width={50}
                height={50}
                className="rounded-full mr-3 md:mr-4"
              />
              <div>
                <h2 className="text-xl md:text-2xl font-bold text-white mb-1">USA Used Auto Parts</h2>
                <p className="text-gray-300 text-xs md:text-sm">Quality Parts Since 2015</p>
              </div>
            </div>
            <p className="text-gray-300 mb-4 md:mb-6 leading-relaxed text-sm md:text-base">
              Your trusted partner for premium automotive parts and accessories.
              We provide reliable, high-quality components to keep your vehicle
              running at peak performance.
            </p>
          </div>

          {/* Quick Links & Commercial Categories */}
          <div>
            <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-white">Commercial Categories</h3>
            <ul className="space-y-1 md:space-y-2">
              <li>
                <Link href="/used-engines" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Used OEM Engines
                </Link>
              </li>
              <li>
                <Link href="/used-transmissions" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Used Transmissions
                </Link>
              </li>
              <li>
                <Link href="/used-body-parts" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Auto Body Parts
                </Link>
              </li>
              <li>
                <Link href="/parts" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  All Catalog Parts
                </Link>
              </li>
              <li>
                <Link href="/refunds" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Warranty & Returns
                </Link>
              </li>
              <li>
                <Link href="/buyer-protection" className="text-emerald-300 hover:text-white transition-colors text-sm md:text-base font-medium">
                  Buyer Protection & Verification
                </Link>
              </li>
              <li>
                <Link href="/car-guide" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base font-medium">
                  Free Vehicle Guide
                </Link>
              </li>
              <li>
                <Link href="/blogs" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Automotive Guides
                </Link>
              </li>
              <li>
                <Link href="/about-us" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Makes (Site-wide SEO Internal Linking) */}
          <div>
            <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-white">Popular Makes</h3>
            <ul className="space-y-1 md:space-y-2">
              <li>
                <Link href="/used-engines/ford" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Ford
                </Link>
              </li>
              <li>
                <Link href="/used-engines/chevrolet" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Chevrolet
                </Link>
              </li>
              <li>
                <Link href="/used-engines/toyota" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Toyota
                </Link>
              </li>
              <li>
                <Link href="/used-engines/honda" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Honda
                </Link>
              </li>
              <li>
                <Link href="/used-transmissions/nissan" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Nissan
                </Link>
              </li>
              <li>
                <Link href="/used-engines/jeep" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Jeep
                </Link>
              </li>
              <li>
                <Link href="/used-engines/ram" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  Ram
                </Link>
              </li>
              <li>
                <Link href="/used-engines/gmc" className="text-gray-300 hover:text-white transition-colors text-sm md:text-base">
                  GMC
                </Link>
              </li>
            </ul>
          </div>

          {/* Phone and Address */}
          <div>
            <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-white">Contact Info</h3>
            <div className="space-y-2 md:space-y-3">
              <div>
                <p className="text-gray-300 text-xs md:text-sm mb-1">Phone</p>
                <a
                  href="tel:+16173187948"
                  className="text-white hover:text-blue-300 transition-colors text-sm md:text-base"
                >
                  +1 617 318 7948
                </a>
              </div>

              <div>
                <p className="text-gray-300 text-xs md:text-sm mb-1">Address</p>
                <p className="text-white text-xs md:text-sm">
                  86 E Howard St<br />
                  Quincy, MA 02169, USA
                </p>
              </div>
            </div>
          </div>

          {/* Email - Last Column */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-white">Email</h3>
            <div>
              <a
                href="mailto:part@usausedautopart.com"
                className="text-white hover:text-blue-300 transition-colors text-sm md:text-base break-all"
              >
                part@usausedautopart.com
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-700 pt-4 md:pt-8 mt-6 md:mt-8">
          <div className="text-center">
            <p className="text-gray-300 text-xs md:text-sm">
              &copy; {new Date().getFullYear()} USA Used Auto Parts. All rights reserved.
            </p>
            <p className="text-gray-400 text-xs mt-1">
              86 E Howard St, Quincy, MA 02169 &bull; +1 (617) 318-7948 &bull; Official Domain: usausedautopart.com (Unaffiliated with lookalike auto part sites)
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

