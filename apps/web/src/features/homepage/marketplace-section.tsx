import Link from "next/link";

const products = [
  {
    id: "arduino-uno",
    name: "Arduino Uno R3",
    category: "Microcontrollers",
    price: 1200,
    seller: "Engineering Hub Seller",
    initials: "AU",
  },
  {
    id: "multimeter",
    name: "Digital Multimeter",
    category: "Test Equipment",
    price: 1800,
    seller: "Engineering Hub Seller",
    initials: "DM",
  },
  {
    id: "jumper-wires",
    name: "Jumper Wire Kit",
    category: "Components",
    price: 450,
    seller: "Engineering Hub Seller",
    initials: "JW",
  },
  {
    id: "esp32",
    name: "ESP32 Development Board",
    category: "Microcontrollers",
    price: 1500,
    seller: "Engineering Hub Seller",
    initials: "E3",
  },
  {
    id: "soldering-kit",
    name: "Soldering Kit",
    category: "Tools",
    price: 2500,
    seller: "Engineering Hub Seller",
    initials: "SK",
  },
  {
    id: "breadboard",
    name: "Full Size Breadboard",
    category: "Prototyping",
    price: 650,
    seller: "Engineering Hub Seller",
    initials: "BB",
  },
];

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(price);
}

function createWhatsAppLink(productName: string) {
  /*
   * Temporary seller number.
   * This will eventually come from the Marketplace API.
   */
  const sellerNumber = "254700000000";

  const message = encodeURIComponent(
    `Hello, I'm interested in buying "${productName}" from Engineering Hub. Is it still available?`
  );

  return `https://wa.me/${sellerNumber}?text=${message}`;
}

export function MarketplaceSection() {
  /*
   * Duplicate the products so the CSS animation
   * can create a seamless continuous loop.
   */
  const scrollingProducts = [...products, ...products];

  return (
    <section className="overflow-hidden bg-[#172033] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#7DD3FC]">
              Engineering Marketplace
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
              Find what you need.
              <br />
              <span className="text-[#6C7EEA]">Sell what you build.</span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 md:text-lg md:leading-8">
              Discover engineering equipment, components, projects and
              services from the Engineering Hub community.
            </p>
          </div>

          <Link
            href="/marketplace"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-white transition-colors hover:text-[#7DD3FC] md:self-auto"
          >
            <span>Visit marketplace</span>

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Continuous marketplace slider */}
      <div className="relative mt-14">
        {/* Left fade */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#172033] to-transparent md:w-40" />

        {/* Right fade */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#172033] to-transparent md:w-40" />

        <div className="marketplace-slider">
          <div className="marketplace-track">
            {scrollingProducts.map((product, index) => (
              <article
                key={`${product.id}-${index}`}
                className="group relative w-[280px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white p-5 shadow-lg transition-transform duration-300 hover:-translate-y-1 md:w-[320px]"
              >
                {/* Product visual */}
                <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#EEF0FF] via-[#F5F8FC] to-[#E8F7FF]">
                  {/* Technical grid */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.05]"
                    style={{
                      backgroundImage: `
                        linear-gradient(#29258F 1px, transparent 1px),
                        linear-gradient(90deg, #29258F 1px, transparent 1px)
                      `,
                      backgroundSize: "28px 28px",
                    }}
                  />

                  {/* Product placeholder */}
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-[#29258F] shadow-md">
                    {product.initials}
                  </div>

                  {/* Category */}
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-sm">
                    {product.category}
                  </span>
                </div>

                {/* Product information */}
                <div className="mt-5">
                  <h3 className="text-lg font-bold text-[#172033]">
                    {product.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Sold by {product.seller}
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <span className="text-lg font-bold text-[#29258F]">
                      {formatPrice(product.price)}
                    </span>

                    <a
                      href={createWhatsAppLink(product.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-[#29258F] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#201d72]"
                    >
                      Buy
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Sell call-to-action */}
      <div className="mx-auto mt-12 max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm sm:flex-row sm:items-center md:p-7">
          <div>
            <p className="font-semibold text-white">Have something to sell?</p>

            <p className="mt-1 text-sm text-slate-400">
              List your equipment, components, projects or services on
              Engineering Hub.
            </p>
          </div>

          <Link
            href="/marketplace/sell"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#6C7EEA] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#596BD6]"
          >
            Start selling
          </Link>
        </div>
      </div>
    </section>
  );
}