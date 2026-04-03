import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ShoppingCart,
  Zap,
  ShieldCheck,
  Layers,
  LayoutGrid,
  Truck,
  ArrowRight,
  Star,
  Rocket,
  Heart,
  CheckCircle2,
  ExternalLink,
  TrendingUp,
  Users,
  Award,
  Target,
  Clock,
  RefreshCw,
  Headphones,
  CreditCard,
  Globe,
  ThumbsUp,
  BadgeCheck,
  Eye,
  Boxes,
  BarChart3,
  Shield,
  Smile,
  MapPin,
} from "lucide-react";

const PROJECT_NAME = "ShopEasy";

/* ───────── Animated counter hook ───────── */
const useCounter = (end: number, duration = 2000) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    let frameId = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const tick = (now: number) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * end));
            if (progress < 1) frameId = requestAnimationFrame(tick);
          };
          frameId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [end, duration]);

  return { count, ref };
};

/* ───────── Scroll reveal hook ───────── */
const useReveal = (threshold = 0.15) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setVisible(true);
      },
      { threshold }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, visible };
};

/* ───────── Feature card (Amazon-style service promise) ───────── */
const ServiceCard = ({
  icon,
  title,
  desc,
  delay,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  delay: number;
}) => {
  const { ref, visible } = useReveal();

  return (
    <div
      ref={ref}
      className={`group relative flex flex-col items-center rounded-xl border border-gray-200 bg-white px-5 py-8 text-center shadow-sm transition-all duration-600 hover:border-[#FF9900]/40 hover:shadow-lg ${
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF8EE] text-[#FF9900] transition-transform duration-300 group-hover:scale-110">
        {icon}
      </div>
      <h3 className="text-[15px] font-bold text-[#0F1111]">{title}</h3>
      <p className="mt-2 text-[13px] leading-relaxed text-[#565959]">{desc}</p>
    </div>
  );
};

/* ───────── Roadmap item ───────── */
const RoadmapItem = ({
  text,
  done,
}: {
  text: string;
  done?: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white px-4 py-3 transition-all hover:border-[#FF9900]/30 hover:shadow-sm">
    {done ? (
      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#067D62]" />
    ) : (
      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-gray-300">
        <div className="h-1.5 w-1.5 rounded-full bg-gray-300" />
      </div>
    )}
    <span
      className={`text-sm ${
        done
          ? "font-medium text-[#0F1111]"
          : "font-normal text-[#565959]"
      }`}
    >
      {text}
    </span>
    {done && (
      <span className="ml-auto rounded-md bg-[#F0FCF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#067D62]">
        Done
      </span>
    )}
  </div>
);

/* ───────── Testimonial card ───────── */
const TestimonialCard = ({
  name,
  role,
  text,
  rating,
}: {
  name: string;
  role: string;
  text: string;
  rating: number;
}) => (
  <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md">
    <div className="mb-3 flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < rating ? "fill-[#FFA41C] text-[#FFA41C]" : "text-gray-200"
          }`}
        />
      ))}
    </div>
    <p className="text-sm leading-relaxed text-[#565959]">"{text}"</p>
    <div className="mt-4 flex items-center gap-3 border-t border-gray-100 pt-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#232F3E] text-sm font-bold text-white">
        {name.charAt(0)}
      </div>
      <div>
        <p className="text-sm font-bold text-[#0F1111]">{name}</p>
        <p className="text-xs text-[#565959]">{role}</p>
      </div>
      <BadgeCheck className="ml-auto h-5 w-5 text-[#007185]" />
    </div>
  </div>
);

/* ═══════════════════ MAIN COMPONENT ═══════════════════ */
const About = () => {
  const stats = [
    { ...useCounter(10000), label: "Happy Customers", suffix: "+", icon: Users },
    { ...useCounter(500), label: "Products", suffix: "+", icon: Package },
    { ...useCounter(50), label: "Categories", suffix: "+", icon: LayoutGrid },
    { ...useCounter(99), label: "Satisfaction", suffix: "%", icon: Award },
  ];

  const heroReveal = useReveal(0.1);
  const whyReveal = useReveal();
  const ctaReveal = useReveal();

  return (
    <div className="min-h-screen w-full bg-[#EAEDED]">
      {/* ─── Amazon-style top accent bar ─── */}
      <div className="h-1 w-full bg-gradient-to-r from-[#FF9900] via-[#FFA41C] to-[#FFD814]" />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ═══════ HERO SECTION ═══════ */}
        <div
          ref={heroReveal.ref}
          className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-700 ${
            heroReveal.visible
              ? "translate-y-0 opacity-100"
              : "translate-y-4 opacity-0"
          }`}
        >
          <div className="grid lg:grid-cols-[1fr,420px]">
            {/* Left content */}
            <div className="p-8 sm:p-10 lg:p-14">
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-[#232F3E] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FF9900]">
                <Zap className="h-3 w-3" />
                About {PROJECT_NAME}
              </div>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0F1111] sm:text-4xl lg:text-[44px]">
                Your Destination for
                <span className="block text-[#FF9900]">
                  Smarter Shopping
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#565959]">
                {PROJECT_NAME} delivers a seamless shopping experience with a
                modern product catalog, intelligent cart management, and
                lightning-fast performance — built for customers who expect the
                best.
              </p>

              {/* Trust badges row */}
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                {[
                  { icon: Truck, text: "Free Shipping" },
                  { icon: ShieldCheck, text: "Secure Checkout" },
                  { icon: RefreshCw, text: "Easy Returns" },
                  { icon: Headphones, text: "24/7 Support" },
                ].map((item) => (
                  <div
                    key={item.text}
                    className="flex items-center gap-2 text-sm text-[#0F1111]"
                  >
                    <item.icon className="h-4 w-4 text-[#067D62]" />
                    <span className="font-medium">{item.text}</span>
                  </div>
                ))}
              </div>

              {/* CTA Buttons */}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-3.5 text-sm font-bold text-[#0F1111] shadow-sm transition-all hover:from-[#F7CA00] hover:to-[#F08804] hover:shadow-md active:scale-[0.98]"
                >
                  <Package className="h-4 w-4" />
                  Start Shopping
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  to="/cart"
                  className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 bg-white px-8 py-3.5 text-sm font-bold text-[#0F1111] shadow-sm transition-all hover:border-[#FF9900]/50 hover:bg-gray-50 hover:shadow-md active:scale-[0.98]"
                >
                  <ShoppingCart className="h-4 w-4" />
                  View Cart
                </Link>
              </div>
            </div>

            {/* Right — Smart Cart highlight */}
            <div className="border-t border-gray-200 bg-[#F7F8FA] p-8 lg:border-l lg:border-t-0">
              <div className="mb-5 flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#232F3E] text-white">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F1111]">
                    Smart Cart
                  </h2>
                  <p className="text-xs text-[#565959]">
                    Intelligent cart management
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: Layers,
                    title: "Grouped Items",
                    desc: "Same product appears as one row — quantities auto merge.",
                  },
                  {
                    icon: TrendingUp,
                    title: "Auto Quantity",
                    desc: "Re-adding a product increases its quantity seamlessly.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Min Qty Protection",
                    desc: "Quantity never goes below 1 — remove to delete.",
                  },
                  {
                    icon: Eye,
                    title: "Live Badge",
                    desc: "Cart badge always shows unique items at a glance.",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex gap-3 rounded-lg border border-gray-200 bg-white p-3.5 transition-all hover:border-[#FF9900]/30 hover:shadow-sm"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#FFF8EE] text-[#FF9900]">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F1111]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#565959]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ═══════ STATS BAR ═══════ */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              ref={stat.ref}
              className="group flex flex-col items-center rounded-xl border border-gray-200 bg-white py-6 text-center shadow-sm transition-all hover:border-[#FF9900]/40 hover:shadow-md"
            >
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF8EE] text-[#FF9900] transition-transform duration-300 group-hover:scale-110">
                <stat.icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-extrabold text-[#0F1111] sm:text-3xl">
                {stat.count}
                <span className="text-[#FF9900]">{stat.suffix}</span>
              </p>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-[#565959]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* ═══════ DELIVERY PROMISE STRIP ═══════ */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              icon: Truck,
              title: "Free Delivery",
              desc: "On orders over $25",
              color: "text-[#067D62]",
              bg: "bg-[#F0FCF5]",
            },
            {
              icon: RefreshCw,
              title: "Easy Returns",
              desc: "30-day return policy",
              color: "text-[#C7511F]",
              bg: "bg-[#FFF5EE]",
            },
            {
              icon: CreditCard,
              title: "Secure Payment",
              desc: "256-bit SSL encryption",
              color: "text-[#007185]",
              bg: "bg-[#F0F8FA]",
            },
            {
              icon: Clock,
              title: "Fast Checkout",
              desc: "One-click ordering",
              color: "text-[#8B6914]",
              bg: "bg-[#FFFBF0]",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${item.bg} ${item.color}`}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F1111]">
                  {item.title}
                </p>
                <p className="text-xs text-[#565959]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ═══════ CORE FEATURES ═══════ */}
        <div className="mt-10">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-extrabold text-[#0F1111] sm:text-3xl">
              Why Customers Love{" "}
              <span className="text-[#FF9900]">{PROJECT_NAME}</span>
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#565959]">
              Built with modern technology for a delightful, frustration-free
              shopping experience.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ServiceCard
              icon={<Boxes className="h-6 w-6" />}
              title="Curated Product Catalog"
              desc="Browse products in a beautiful, organized grid with instant access to details and actions."
              delay={0}
            />
            <ServiceCard
              icon={<ShoppingCart className="h-6 w-6" />}
              title="Intelligent Cart System"
              desc="Products auto-group, quantities auto-merge, and your selections persist as you shop."
              delay={80}
            />
            <ServiceCard
              icon={<BarChart3 className="h-6 w-6" />}
              title="Real-Time Summaries"
              desc="See subtotals, quantities, and cart value update instantly — no page reloads needed."
              delay={160}
            />
            <ServiceCard
              icon={<Zap className="h-6 w-6" />}
              title="Blazing Performance"
              desc="Every click, add, and update happens instantly. No spinners, no waiting around."
              delay={240}
            />
            <ServiceCard
              icon={<Globe className="h-6 w-6" />}
              title="Responsive Everywhere"
              desc="Perfect on phones, tablets, and desktops. Every pixel is crafted for every screen."
              delay={320}
            />
            <ServiceCard
              icon={<Shield className="h-6 w-6" />}
              title="Secure & Reliable"
              desc="Your cart data never gets lost. Built with reliability and data integrity in mind."
              delay={400}
            />
          </div>
        </div>

        {/* ═══════ TESTIMONIALS ═══════ */}
        <div className="mt-10">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F1111] sm:text-2xl">
                What Our Customers Say
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-4 w-4 fill-[#FFA41C] text-[#FFA41C]"
                    />
                  ))}
                </div>
                <span className="text-sm text-[#007185]">
                  4.8 out of 5 · 2,400+ ratings
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TestimonialCard
              name="Sarah Mitchell"
              role="Verified Buyer"
              text="The cart system is incredibly smart. I love how it groups my items and updates quantities automatically. Best shopping UX I've seen!"
              rating={5}
            />
            <TestimonialCard
              name="James Rodriguez"
              role="Verified Buyer"
              text="Super fast, responsive design, and the checkout summary is crystal clear. It's like Amazon but simpler and cleaner."
              rating={5}
            />
            <TestimonialCard
              name="Emily Chen"
              role="Verified Buyer"
              text="Finally a store that works perfectly on my phone. The product grid is beautiful and adding to cart is seamless."
              rating={4}
            />
          </div>
        </div>

        {/* ═══════ ROADMAP + WHY SECTION ═══════ */}
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {/* Roadmap */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#232F3E] text-white">
                <Rocket className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0F1111]">
                  Product Roadmap
                </h2>
                <p className="text-xs text-[#565959]">
                  What's shipped & what's coming next
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <RoadmapItem text="Product browsing & responsive grid view" done />
              <RoadmapItem text="Smart cart with quantity control" done />
              <RoadmapItem text="Fully responsive design (mobile + desktop)" done />
              <RoadmapItem text="Modern, clean UI with smooth transitions" done />
              <RoadmapItem text="Checkout page & payment integration" />
              <RoadmapItem text="User accounts & order history" />
              <RoadmapItem text="Wishlist & favorites" />
              <RoadmapItem text="Search, filters & product sorting" />
            </div>

            <div className="mt-5 rounded-lg border border-[#FFF0D6] bg-[#FFFBF0] p-3">
              <p className="flex items-start gap-2 text-xs text-[#8B6914]">
                <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong>4 of 8 milestones completed.</strong> We ship updates
                  regularly — stay tuned for more features!
                </span>
              </p>
            </div>
          </div>

          {/* Why ShopEasy */}
          <div
            ref={whyReveal.ref}
            className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-700 sm:p-8 ${
              whyReveal.visible
                ? "translate-y-0 opacity-100"
                : "translate-y-4 opacity-0"
            }`}
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#067D62] text-white">
                <ThumbsUp className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#0F1111]">
                  Why {PROJECT_NAME}?
                </h2>
                <p className="text-xs text-[#565959]">
                  Built different, built better
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#565959]">
              {PROJECT_NAME} is designed to remove friction from online
              shopping. Our smart cart groups products into unique rows,
              quantities adjust with a single click, and the badge count always
              reflects what's really in your cart.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                {
                  icon: Zap,
                  label: "Lightning Fast",
                  desc: "Instant responses",
                  bg: "bg-[#FFF8EE]",
                  color: "text-[#FF9900]",
                },
                {
                  icon: ShieldCheck,
                  label: "Reliable",
                  desc: "Zero data loss",
                  bg: "bg-[#F0FCF5]",
                  color: "text-[#067D62]",
                },
                {
                  icon: Smile,
                  label: "Intuitive",
                  desc: "Zero learning curve",
                  bg: "bg-[#F0F8FA]",
                  color: "text-[#007185]",
                },
                {
                  icon: Layers,
                  label: "Organized",
                  desc: "Clean architecture",
                  bg: "bg-[#FFF5EE]",
                  color: "text-[#C7511F]",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="group flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50/50 p-3.5 transition-all hover:border-[#FF9900]/30 hover:bg-white hover:shadow-sm"
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.bg} ${item.color} transition-transform group-hover:scale-110`}
                  >
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F1111]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#565959]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ═══════ CTA BANNER ═══════ */}
        <div
          ref={ctaReveal.ref}
          className={`mt-10 overflow-hidden rounded-xl border border-gray-200 shadow-sm transition-all duration-700 ${
            ctaReveal.visible
              ? "translate-y-0 opacity-100"
              : "translate-y-4 opacity-0"
          }`}
        >
          <div className="relative bg-[#232F3E] px-8 py-12 text-center sm:px-12 sm:py-16">
            {/* Decorative elements */}
            <div className="pointer-events-none absolute left-0 top-0 h-full w-full overflow-hidden">
              <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#FF9900]/10 blur-3xl" />
              <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[#FF9900]/10 blur-3xl" />
              <div className="absolute left-1/2 top-0 h-px w-1/2 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#FF9900]/30 to-transparent" />
            </div>

            <div className="relative">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-[#FF9900]/30 bg-[#FF9900]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#FF9900]">
                <MapPin className="h-3.5 w-3.5" />
                Your next stop
              </div>

              <h2 className="text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl">
                Ready to experience{" "}
                <span className="text-[#FF9900]">{PROJECT_NAME}</span>?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm text-gray-400">
                Browse our curated collection of products and experience the
                smartest cart system you've ever used.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/shop"
                  className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FFD814] to-[#FF9900] px-8 py-4 text-sm font-bold text-[#0F1111] shadow-lg transition-all hover:from-[#F7CA00] hover:to-[#F08804] hover:shadow-xl active:scale-[0.98]"
                >
                  <Package className="h-4 w-4" />
                  Browse Products
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-500 px-8 py-4 text-sm font-bold text-white transition-all hover:border-gray-400 hover:bg-white/5"
                >
                  <ExternalLink className="h-4 w-4" />
                  Contact Us
                </Link>
              </div>

              {/* Amazon-style trust row */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-400">
                {[
                  { icon: ShieldCheck, text: "Secure" },
                  { icon: Truck, text: "Free Shipping" },
                  { icon: RefreshCw, text: "Easy Returns" },
                  { icon: Headphones, text: "24/7 Support" },
                ].map((item) => (
                  <span
                    key={item.text}
                    className="flex items-center gap-1.5"
                  >
                    <item.icon className="h-3.5 w-3.5 text-[#FF9900]" />
                    {item.text}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ═══════ FOOTER ═══════ */}
        <div className="mt-8 border-t border-gray-300 pt-6 text-center">
          <p className="text-xs text-[#565959]">
            © {new Date().getFullYear()} {PROJECT_NAME} · Built with{" "}
            <Heart className="inline h-3 w-3 text-[#FF6B6B]" /> by Dawood
            Iftekhar
          </p>
          <div className="mt-3 flex items-center justify-center gap-4 text-xs text-[#007185]">
            <Link to="/shop" className="hover:text-[#C7511F] hover:underline">
              Shop
            </Link>
            <Link to="/cart" className="hover:text-[#C7511F] hover:underline">
              Cart
            </Link>
            <Link
              to="/contact"
              className="hover:text-[#C7511F] hover:underline"
            >
              Contact
            </Link>
          </div>
        </div>

        <div className="h-6" />
      </div>
    </div>
  );
};

export default About;