import Image from 'next/image';

const CAR_BRAND_LOGOS = [
  { src: '/sliderImages/BrandLogo_1.png', alt: 'OEM Auto Parts Brand Partner 1' },
  { src: '/sliderImages/BrandLogo_3.png', alt: 'OEM Auto Parts Brand Partner 2' },
  { src: '/sliderImages/BrandLogo_4.png', alt: 'OEM Auto Parts Brand Partner 3' },
  { src: '/sliderImages/BrandLogo_6.png', alt: 'OEM Auto Parts Brand Partner 4' },
  { src: '/sliderImages/BrandLogo_7.png', alt: 'OEM Auto Parts Brand Partner 5' },
  { src: '/sliderImages/BrandLogo_8.png', alt: 'OEM Auto Parts Brand Partner 6' },
  { src: '/sliderImages/BrandLogo_9.png', alt: 'OEM Auto Parts Brand Partner 7' },
  { src: '/sliderImages/BrandLogo_10.png', alt: 'OEM Auto Parts Brand Partner 8' },
  { src: '/sliderImages/BrandLogo_12.png', alt: 'OEM Auto Parts Brand Partner 9' },
  { src: '/sliderImages/BrandLogo_13.png', alt: 'OEM Auto Parts Brand Partner 10' },
  { src: '/sliderImages/BrandLogo_15.png', alt: 'OEM Auto Parts Brand Partner 11' },
  { src: '/sliderImages/BrandLogo_16.png', alt: 'OEM Auto Parts Brand Partner 12' },
  { src: '/sliderImages/BrandLogo_17.png', alt: 'OEM Auto Parts Brand Partner 13' },
  { src: '/sliderImages/BrandLogo_18.png', alt: 'OEM Auto Parts Brand Partner 14' },
  { src: '/sliderImages/BrandLogo_19.png', alt: 'OEM Auto Parts Brand Partner 15' },
  { src: '/sliderImages/BrandLogo_20.png', alt: 'OEM Auto Parts Brand Partner 16' },
  { src: '/sliderImages/BrandLogo_21.png', alt: 'OEM Auto Parts Brand Partner 17' },
];

export default function CarCompanySlider() {
  return (
    <section aria-label="Supported Automotive Brands" className="w-full overflow-hidden py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 overflow-hidden">
        <div className="flex w-max animate-brand-marquee hover:[animation-play-state:paused]">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center gap-10 pr-10 shrink-0"
            >
              {CAR_BRAND_LOGOS.map((logo, index) => (
                <div
                  key={`${dup}-${index}`}
                  className="flex items-center justify-center w-[160px] sm:w-[200px] h-[110px] shrink-0"
                >
                  <Image
                    src={logo.src}
                    alt={dup === 0 ? logo.alt : ''}
                    width={200}
                    height={110}
                    sizes="200px"
                    loading="lazy"
                    className="max-h-[100px] w-auto object-contain"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
