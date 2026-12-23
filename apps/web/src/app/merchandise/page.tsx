"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

type Club = {
id: string;
name: string;
shortName: string;
description: string;
color: string;
};

type Product = {
id: number;
name: string;
description: string;
price: number;
clubId: string;
category: string;
image: string;
sizes: string[];
featured?: boolean;
};

const clubs: Club[] = [
{
id: "ieee",
name: "IEEE Student Branch",
shortName: "IEEE",
description: "Wear your passion for electrical and electronic engineering.",
color: "from-blue-700 to-indigo-600",
},
{
id: "robotics",
name: "Robotics Club",
shortName: "Robotics",
description: "For builders, makers, and future innovators.",
color: "from-violet-700 to-purple-600",
},
{
id: "renewable-energy",
name: "Renewable Energy Club",
shortName: "Renewable Energy",
description: "Represent a cleaner and more sustainable future.",
color: "from-emerald-700 to-teal-600",
},
{
id: "engineering-society",
name: "Engineering Society",
shortName: "Engineering Society",
description: "Show your pride in the engineering community.",
color: "from-orange-600 to-rose-600",
},
];

const products: Product[] = [
{
id: 1,
name: "IEEE Classic Hoodie",
description: "A comfortable hoodie for events, workshops, and everyday campus wear.",
price: 1800,
clubId: "ieee",
category: "Hoodies",
image:
"https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
featured: true,
},
{
id: 2,
name: "Engineering Club T-Shirt",
description: "A lightweight everyday T-shirt for engineering students.",
price: 800,
clubId: "engineering-society",
category: "T-Shirts",
image:
"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
featured: true,
},
{
id: 3,
name: "Robotics Club Hoodie",
description: "A casual hoodie for robotics enthusiasts and makers.",
price: 2000,
clubId: "robotics",
category: "Hoodies",
image:
"https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
featured: true,
},
{
id: 4,
name: "Renewable Energy T-Shirt",
description: "Celebrate clean energy and sustainable engineering.",
price: 850,
clubId: "renewable-energy",
category: "T-Shirts",
image:
"https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
featured: true,
},
{
id: 5,
name: "IEEE Branded Cap",
description: "A simple cap for campus activities and outdoor events.",
price: 500,
clubId: "ieee",
category: "Accessories",
image:
"https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85",
sizes: ["One size"],
},
{
id: 6,
name: "Engineering Notebook",
description: "Keep your designs, calculations, and project ideas together.",
price: 350,
clubId: "engineering-society",
category: "Stationery",
image:
"https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=85",
sizes: ["One size"],
},
{
id: 7,
name: "Robotics Club T-Shirt",
description: "A comfortable T-shirt for robotics meetings and competitions.",
price: 900,
clubId: "robotics",
category: "T-Shirts",
image:
"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
},
{
id: 8,
name: "Renewable Energy Hoodie",
description: "A warm hoodie for students passionate about sustainable energy.",
price: 1900,
clubId: "renewable-energy",
category: "Hoodies",
image:
"https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85",
sizes: ["S", "M", "L", "XL", "XXL"],
},
];

const clubWhatsAppNumbers: Record<string, string> = {
// Add a club's WhatsApp number here when it is confirmed.
// Example: ieee: "2547XXXXXXXX",
};

function formatPrice(price: number) {
  return `KSh ${price.toLocaleString("en-KE")}`;
}

function ProductCard({
product,
onOrder,
}: {
product: Product;
onOrder: (product: Product) => void;
}) {
const club = clubs.find((item) => item.id === product.clubId);

return (
<article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
<div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
  <Image
    src={product.image}
    alt={product.name}
    fill
    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
    className="object-cover transition-transform duration-500 group-hover:scale-105"
  />

  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm">
    {product.category}
  </span>
</div>

  <div className="p-5">
    <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
      {club?.shortName ?? "Engineering Club"}
    </p>

    <h3 className="mt-2 text-lg font-extrabold text-slate-900">
      {product.name}
    </h3>

    <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-500">
      {product.description}
    </p>

    <div className="mt-5 flex items-center justify-between gap-3">
      <p className="text-lg font-black text-slate-900">
        {formatPrice(product.price)}
      </p>

      <button
        type="button"
        onClick={() => onOrder(product)}
        className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800"
      >
        Order
      </button>
    </div>
  </div>
</article>

);
}

export default function MerchandisePage() {
const [search, setSearch] = useState("");
const [selectedClub, setSelectedClub] = useState("all");
const [selectedCategory, setSelectedCategory] = useState("all");
const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

const [customerName, setCustomerName] = useState("");
const [phoneNumber, setPhoneNumber] = useState("");
const [registrationNumber, setRegistrationNumber] = useState("");
const [selectedSize, setSelectedSize] = useState("");
const [quantity, setQuantity] = useState(1);
const [orderMessage, setOrderMessage] = useState("");

const categories = useMemo(
() => Array.from(new Set(products.map((product) => product.category))),
[],
);

const filteredProducts = useMemo(() => {
const normalizedSearch = search.trim().toLowerCase();

return products.filter((product) => {
  const club = clubs.find((item) => item.id === product.clubId);

  const matchesSearch =
    !normalizedSearch ||
    product.name.toLowerCase().includes(normalizedSearch) ||
    product.description.toLowerCase().includes(normalizedSearch) ||
    club?.name.toLowerCase().includes(normalizedSearch);

  const matchesClub =
    selectedClub === "all" || product.clubId === selectedClub;

  const matchesCategory =
    selectedCategory === "all" ||
    product.category === selectedCategory;

  return matchesSearch && matchesClub && matchesCategory;
});

}, [search, selectedClub, selectedCategory]);

const featuredProducts = products.filter((product) => product.featured);

function openOrder(product: Product) {
setSelectedProduct(product);
setSelectedSize(product.sizes[0] ?? "");
setQuantity(1);
setOrderMessage("");
}

function closeOrder() {
setSelectedProduct(null);
setOrderMessage("");
}

function submitOrder(event: React.FormEvent<HTMLFormElement>) {
event.preventDefault();

if (!selectedProduct) return;

const club = clubs.find((item) => item.id === selectedProduct.clubId);
const whatsappNumber = clubWhatsAppNumbers[selectedProduct.clubId];

const message = [
  `Hello ${club?.name ?? "Club Merchandise Team"},`,
  "",
  "I would like to order the following merchandise:",
  `Product: ${selectedProduct.name}`,
  `Quantity: ${quantity}`,
  `Size: ${selectedSize}`,
  `Unit price: ${formatPrice(selectedProduct.price)}`,
  `Total: ${formatPrice(selectedProduct.price * quantity)}`,
  `Name: ${customerName}`,
  `Phone: ${phoneNumber}`,
  `Registration number: ${registrationNumber || "Not provided"}`,
].join("\n");

if (whatsappNumber) {
  window.open(
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer",
  );
  setOrderMessage(
    "Your order details have been prepared in WhatsApp. Review and send the message to the club to place your order.",
  );
  return;
}

setOrderMessage(
  "Your order details have been prepared, but this club's WhatsApp number has not been configured yet. No order has been sent or saved. Please contact the club directly to complete your order.",
);

}

return (
<main className="min-h-screen bg-[#F7F8FC] text-slate-900">
{/* Hero */}
<section className="relative isolate overflow-hidden bg-[#211B67] text-white">
<div className="absolute inset-0 -z-20">
  <Image
    src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1600&q=90"
    alt=""
    fill
    priority
    sizes="100vw"
    className="object-cover opacity-20"
  />
</div>

    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#211B67] via-[#29258F]/95 to-[#4338CA]/75" />

    <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 md:py-28 lg:grid-cols-2 lg:px-12">
      <div>
        <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-violet-100">
          Official Club Merchandise
        </span>

        <h1 className="mt-6 max-w-2xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Wear your club.
          <span className="block text-cyan-300">Represent your passion.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-8 text-violet-100 sm:text-lg">
          Discover hoodies, T-shirts, accessories, and other merchandise
          from engineering clubs. Browse the collection and contact the
          relevant club to place an order.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <a
            href="#collection"
            className="rounded-xl bg-white px-6 py-3.5 font-bold text-[#29258F] transition hover:bg-violet-100"
          >
            Explore collection
          </a>

          <a
            href="#clubs"
            className="rounded-xl border border-white/35 px-6 py-3.5 font-bold text-white transition hover:bg-white/10"
          >
            Browse clubs
          </a>
        </div>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-violet-100">
          <span>{clubs.length} club collections</span>
          <span>{products.length} sample products</span>
          <span>Club-specific ordering</span>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-lg">
        <div className="absolute -inset-4 rounded-[2rem] bg-cyan-300/15 blur-2xl" />
        <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-sm">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
            <Image
              src="https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=90"
              alt="Example club hoodie merchandise"
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-extrabold">Made for the engineering community</p>
              <p className="mt-1 text-sm text-violet-100">
                Find your club. Find your style.
              </p>
            </div>
            <span className="rounded-full bg-cyan-300 px-3 py-2 text-xs font-black text-[#211B67]">
              E-HUB
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>

  {/* Club collections */}
  <section id="clubs" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-violet-700">
          Shop by community
        </p>
        <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
          Explore club collections
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-slate-500">
          Each club can have its own merchandise collection while appearing
          in one central store.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setSelectedClub("all");
          document.getElementById("collection")?.scrollIntoView({
            behavior: "smooth",
          });
        }}
        className="self-start rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 sm:self-auto"
      >
        View all products
      </button>
    </div>

    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {clubs.map((club) => (
        <button
          type="button"
          key={club.id}
          onClick={() => {
            setSelectedClub(club.id);
            document.getElementById("collection")?.scrollIntoView({
              behavior: "smooth",
            });
          }}
          className="group rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg"
        >
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${club.color} text-lg font-black text-white shadow-md`}
          >
            {club.shortName.slice(0, 2).toUpperCase()}
          </div>

          <h3 className="mt-5 text-lg font-extrabold">{club.name}</h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {club.description}
          </p>

          <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-violet-700">
            Explore collection
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </span>
        </button>
      ))}
    </div>
  </section>

  {/* Featured products */}
  <section className="border-y border-slate-200 bg-white py-16">
    <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
      <div className="mb-8">
        <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-violet-700">
          Handpicked for you
        </p>
        <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
          Featured merchandise
        </h2>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {featuredProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onOrder={openOrder}
          />
        ))}
      </div>
    </div>
  </section>

  {/* Full collection */}
  <section
    id="collection"
    className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 lg:px-12"
  >
    <div>
      <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-violet-700">
        The merchandise store
      </p>
      <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
        Find your next favourite
      </h2>
      <p className="mt-3 max-w-2xl leading-7 text-slate-500">
        Search products or filter by club and category. Prices and products
        shown here are demonstration data until the store is connected to
        the backend.
      </p>
    </div>

    <div className="mt-8 grid gap-4 md:grid-cols-[1fr_220px_220px]">
      <div className="relative">
        <label htmlFor="merch-search" className="sr-only">
          Search merchandise
        </label>
        <input
          id="merch-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products or clubs..."
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
        />
      </div>

      <div>
        <label htmlFor="club-filter" className="sr-only">
          Filter by club
        </label>
        <select
          id="club-filter"
          value={selectedClub}
          onChange={(event) => setSelectedClub(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
        >
          <option value="all">All clubs</option>
          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="category-filter" className="sr-only">
          Filter by category
        </label>
        <select
          id="category-filter"
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
        >
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500">
        Showing{" "}
        <span className="font-bold text-slate-900">
          {filteredProducts.length}
        </span>{" "}
        products
      </p>

      {(search || selectedClub !== "all" || selectedCategory !== "all") && (
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setSelectedClub("all");
            setSelectedCategory("all");
          }}
          className="text-sm font-bold text-violet-700 hover:text-violet-900"
        >
          Clear filters
        </button>
      )}
    </div>

    {filteredProducts.length > 0 ? (
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filteredProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onOrder={openOrder}
          />
        ))}
      </div>
    ) : (
      <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <h3 className="text-xl font-extrabold">No products found</h3>
        <p className="mt-2 text-slate-500">
          Try another search term or clear your filters.
        </p>
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setSelectedClub("all");
            setSelectedCategory("all");
          }}
          className="mt-5 rounded-xl bg-violet-700 px-5 py-3 font-bold text-white hover:bg-violet-800"
        >
          Clear filters
        </button>
      </div>
    )}
  </section>

  {/* Club representative call to action */}
  <section className="px-5 pb-16 sm:px-8 lg:px-12">
    <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[2rem] bg-gradient-to-r from-[#211B67] via-[#29258F] to-[#4338CA] p-8 text-white sm:p-10 lg:flex-row lg:items-center">
      <div className="max-w-2xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-300">
          For club leaders
        </p>
        <h2 className="mt-3 text-2xl font-black sm:text-3xl">
          Want to showcase your club merchandise?
        </h2>
        <p className="mt-3 leading-7 text-violet-100">
          Club collections can be managed centrally while keeping each
          club&apos;s products and ordering contact separate.
        </p>
      </div>

      <Link
        href="/clubs"
        className="shrink-0 rounded-xl bg-white px-6 py-3.5 font-bold text-[#29258F] transition hover:bg-violet-100"
      >
        Explore clubs
      </Link>
    </div>
  </section>

  {/* Order modal */}
  {selectedProduct && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeOrder();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-title"
        className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-violet-700">
              Merchandise order
            </p>
            <h2 id="order-title" className="mt-2 text-2xl font-black">
              {selectedProduct.name}
            </h2>
            <p className="mt-2 font-bold text-slate-600">
              {formatPrice(selectedProduct.price)} per item
            </p>
          </div>

          <button
            type="button"
            onClick={closeOrder}
            aria-label="Close order form"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl transition hover:bg-slate-200"
          >
            ×
          </button>
        </div>

        <form onSubmit={submitOrder} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="customer-name"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Full name
            </label>
            <input
              id="customer-name"
              required
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </div>

          <div>
            <label
              htmlFor="customer-phone"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Phone number
            </label>
            <input
              id="customer-phone"
              type="tel"
              required
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              placeholder="e.g. 07XX XXX XXX"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </div>

          <div>
            <label
              htmlFor="registration-number"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Student registration number{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="registration-number"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
              placeholder="Enter your registration number"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-size"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Size
              </label>
              <select
                id="product-size"
                value={selectedSize}
                onChange={(event) => setSelectedSize(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              >
                {selectedProduct.sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-quantity"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Quantity
              </label>
              <input
                id="product-quantity"
                type="number"
                min={1}
                max={20}
                required
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.max(
                      1,
                      Math.min(20, Number(event.target.value) || 1),
                    ),
                  )
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-violet-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-600">
                Estimated total
              </span>
              <span className="text-xl font-black text-violet-800">
                {formatPrice(selectedProduct.price * quantity)}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              This is a demonstration storefront. Prices, stock, and
              ordering have not yet been connected to a backend.
            </p>
          </div>

          {orderMessage && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
            >
              {orderMessage}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-violet-700 px-5 py-4 font-extrabold text-white transition hover:bg-violet-800"
          >
            Prepare order
          </button>

          <p className="text-center text-xs leading-5 text-slate-400">
            Your details are not saved by this demo page. An order is not
            placed until you contact the relevant club and confirm it.
          </p>
        </form>
      </div>
    </div>
  )}
</main>

);
}