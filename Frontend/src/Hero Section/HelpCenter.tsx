import { Link } from "react-router-dom";
import { useAppSelector } from "../Hooks/Hook";
import { useState } from "react";
import {
  Package,
  Truck,
  RotateCcw,
  Heart,
  Star,
  User,
  Search,
  MessageCircle,
  Phone,
  Mail,
  ChevronRight,
  ChevronDown,
  HelpCircle,
  Clock,
  Shield,
  Zap,
} from "lucide-react";

const HelpCenter = () => {
  const user = useAppSelector((state) => state.auth.user);
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const helpTopics = [
    {
      icon: <Package className="h-6 w-6" />,
      title: "Your Orders",
      desc: "Track packages",
      link: "/orders",
      color: "text-[#FF9900]",
      bgColor: "bg-[#FFF4E4]",
      hoverBg: "hover:bg-[#FFE8CC]",
    },
    {
      icon: <Truck className="h-6 w-6" />,
      title: "Shipping & Delivery",
      desc: "Rates & policies",
      link: "/shipping",
      color: "text-[#007185]",
      bgColor: "bg-[#E6F7FA]",
      hoverBg: "hover:bg-[#CCF0F5]",
    },
    {
      icon: <RotateCcw className="h-6 w-6" />,
      title: "Returns & Refunds",
      desc: "Return or exchange",
      link: "/returns",
      color: "text-[#B12704]",
      bgColor: "bg-[#FFF0ED]",
      hoverBg: "hover:bg-[#FFE0D6]",
    },
    {
      icon: <Heart className="h-6 w-6" />,
      title: "Your Lists",
      desc: "View & manage",
      link: "/wishlist",
      color: "text-[#C45500]",
      bgColor: "bg-[#FFF5F0]",
      hoverBg: "hover:bg-[#FFEBE0]",
    },
    {
      icon: <Star className="h-6 w-6" />,
      title: "Your Reviews",
      desc: "Rate products",
      link: "/reviews",
      color: "text-[#FFA41C]",
      bgColor: "bg-[#FFF9E6]",
      hoverBg: "hover:bg-[#FFF3CC]",
    },
    {
      icon: <User className="h-6 w-6" />,
      title: "Your Account",
      desc: "Login & security",
      link: "/account",
      color: "text-[#565959]",
      bgColor: "bg-[#F3F3F3]",
      hoverBg: "hover:bg-[#E8E8E8]",
    },
  ];

  const faqs = [
    {
      q: "Where's my stuff?",
      a: "You can find tracking information in Your Orders. Most orders arrive within 2 days if you're a Prime member. Track your package in real-time and get delivery notifications.",
      category: "Orders",
    },
    {
      q: "Where can I find my order history?",
      a: "Go to Your Orders to see all past purchases, track packages, and print invoices. You can also filter by date range and order status.",
      category: "Orders",
    },
    {
      q: "How do I return an item?",
      a: "Go to Your Orders, find the item, and select Return or Replace Items. We'll provide a prepaid return label. Most returns are processed within 5-7 business days.",
      category: "Returns",
    },
    {
      q: "How do I cancel an order?",
      a: "You can cancel items or orders that haven't entered the shipping process by visiting Your Orders. Look for the 'Cancel items' button next to eligible items.",
      category: "Orders",
    },
    {
      q: "Can I change my shipping address?",
      a: "If the order hasn't shipped yet, you may be able to change the address in Your Orders. Otherwise, try to redirect the package with the carrier using the tracking number.",
      category: "Shipping",
    },
  ];

  const contactOptions = [
    {
      icon: <MessageCircle className="h-5 w-5" />,
      title: "Chat with us",
      desc: "Get instant help",
      link: "/chat",
      badge: "Recommended",
      badgeColor: "bg-[#FF9900] text-white",
    },
    {
      icon: <Phone className="h-5 w-5" />,
      title: "Call Support",
      desc: "24/7 assistance",
      link: "/contact",
      badge: "24/7",
      badgeColor: "bg-[#007185] text-white",
    },
    {
      icon: <Mail className="h-5 w-5" />,
      title: "Email Us",
      desc: "Response in 24h",
      link: "/email",
      badge: null,
      badgeColor: "",
    },
  ];

  const filteredFaqs = searchQuery.trim()
    ? faqs.filter(
        (faq) =>
          faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.a.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : faqs;

  return (
    <div className="min-h-screen bg-[#FFFFFF]">
      {/* ── Hero Section ── */}
      <div className="bg-gradient-to-b from-[#232F3E] to-[#37475A] text-white">
        <div className="w-full px-4 pb-12 pt-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            {/* Top Bar */}
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF9900]">
                  <HelpCircle className="h-7 w-7 text-white" />
                </div>
                <div>
                  <p className="text-[13px] text-[#FFF]/80">Customer Service</p>
                  <h1 className="text-[24px] font-bold">
                    Hi{user?.firstName ? `, ${user.firstName}` : ""}
                  </h1>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="hidden items-center gap-6 md:flex">
                <div className="text-center">
                  <p className="text-[20px] font-bold text-[#FF9900]">24/7</p>
                  <p className="text-[11px] text-[#FFF]/70">Support</p>
                </div>
                <div className="text-center">
                  <p className="text-[20px] font-bold text-[#FF9900]">2min</p>
                  <p className="text-[11px] text-[#FFF]/70">Response</p>
                </div>
                <div className="text-center">
                  <p className="text-[20px] font-bold text-[#FF9900]">98%</p>
                  <p className="text-[11px] text-[#FFF]/70">Satisfaction</p>
                </div>
              </div>
            </div>

            {/* Main Heading */}
            <div className="mb-8 text-center">
              <h2 className="text-[32px] font-normal leading-tight">
                What can we help you with?
              </h2>
              <p className="mt-2 text-[14px] text-[#FFF]/80">
                Search our help topics or browse categories below
              </p>
            </div>

            {/* Search Bar */}
            <div className="relative mx-auto max-w-2xl">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search help topics (e.g., track order, return item)"
                className="h-[48px] w-full rounded-[8px] border-0 bg-white pl-[48px] pr-[120px] text-[15px] text-[#0F1111] shadow-lg placeholder:text-[#565959] focus:outline-none focus:ring-4 focus:ring-[#FF9900]/30"
              />
              <Search className="absolute left-[16px] top-1/2 h-5 w-5 -translate-y-1/2 text-[#565959]" />
              <button
                type="button"
                className="absolute right-[6px] top-1/2 -translate-y-1/2 rounded-[4px] bg-[#FFD814] px-5 py-2 text-[14px] font-medium text-[#0F1111] shadow-sm transition-colors hover:bg-[#F7CA00]"
              >
                Search Help
              </button>
            </div>

            {/* Popular Searches */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-[12px] text-[#FFF]/60">Popular:</span>
              {["Track package", "Return item", "Cancel order", "Refund status"].map((term) => (
                <button
                  key={term}
                  onClick={() => setSearchQuery(term)}
                  className="rounded-full border border-[#FFF]/20 bg-[#FFF]/10 px-3 py-1 text-[12px] text-white transition hover:bg-[#FFF]/20"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* ── Help Topics Cards ── */}
          <section className="mb-10">
            <h2 className="mb-5 text-[20px] font-bold text-[#0F1111]">
              Browse Help Topics
            </h2>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {helpTopics.map((topic) => (
                <Link
                  key={topic.title}
                  to={topic.link}
                  className="group relative overflow-hidden rounded-[8px] border border-[#DDD] bg-white p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-[#FF9900] hover:shadow-lg"
                >
                  <div className={`mb-3 flex h-14 w-14 items-center justify-center rounded-[8px] ${topic.bgColor} ${topic.hoverBg} transition-colors ${topic.color}`}>
                    {topic.icon}
                  </div>

                  <h3 className="text-[14px] font-bold text-[#0F1111]">
                    {topic.title}
                  </h3>

                  <p className="mt-1 text-[12px] text-[#565959]">
                    {topic.desc}
                  </p>

                  <ChevronRight className="absolute right-3 top-4 h-4 w-4 text-[#DDD] transition-all group-hover:translate-x-0.5 group-hover:text-[#FF9900]" />
                </Link>
              ))}
            </div>
          </section>

          {/* ── Two Column Layout ── */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* FAQs - Takes 2 cols */}
            <section className="lg:col-span-2">
              <div className="overflow-hidden rounded-[8px] border border-[#DDD] bg-white shadow-sm">
                <div className="border-b border-[#E7E7E7] bg-gradient-to-r from-[#FAFAFA] to-[#F3F3F3] px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-5 w-5 text-[#FF9900]" />
                      <h2 className="text-[18px] font-bold text-[#0F1111]">
                        Quick Solutions
                      </h2>
                    </div>
                    {searchQuery && (
                      <span className="rounded-full bg-[#FF9900] px-2 py-0.5 text-[11px] font-bold text-white">
                        {filteredFaqs.length}
                      </span>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#E7E7E7]">
                  {filteredFaqs.length === 0 ? (
                    <div className="px-6 py-12 text-center">
                      <Search className="mx-auto mb-3 h-12 w-12 text-[#DDD]" />
                      <p className="text-[15px] font-medium text-[#565959]">
                        No matching results
                      </p>
                      <p className="mt-1 text-[13px] text-[#888]">
                        Try searching for something else
                      </p>
                    </div>
                  ) : (
                    filteredFaqs.map((faq, i) => {
                      const isOpen = openFaq === i;
                      return (
                        <div key={i}>
                          <button
                            onClick={() => setOpenFaq(isOpen ? null : i)}
                            className={`flex w-full items-center justify-between px-6 py-4 text-left transition-colors ${
                              isOpen ? "bg-[#FFF9E6]" : "hover:bg-[#FAFAFA]"
                            }`}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  faq.category === "Orders" ? "bg-[#FFF4E4] text-[#B12704]" :
                                  faq.category === "Returns" ? "bg-[#E6F7FA] text-[#007185]" :
                                  "bg-[#F3F3F3] text-[#565959]"
                                }`}>
                                  {faq.category}
                                </span>
                              </div>
                              <p className="mt-2 pr-2 text-[14px] font-medium text-[#0F1111]">
                                {faq.q}
                              </p>
                            </div>
                            <ChevronDown
                              className={`h-5 w-5 shrink-0 transition-all ${
                                isOpen ? "rotate-180 text-[#FF9900]" : "text-[#888]"
                              }`}
                            />
                          </button>

                          {isOpen && (
                            <div className="border-t border-[#E7E7E7] bg-[#FAFAFA] px-6 pb-4 pt-3">
                              <p className="text-[13px] leading-[20px] text-[#565959]">
                                {faq.a}
                              </p>
                              <div className="mt-4 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <span className="text-[12px] text-[#565959]">
                                    Was this helpful?
                                  </span>
                                  <button className="rounded border border-[#DDD] bg-white px-3 py-1 text-[12px] font-medium text-[#0F1111] hover:bg-[#F7F8F8]">
                                    Yes
                                  </button>
                                  <button className="rounded border border-[#DDD] bg-white px-3 py-1 text-[12px] font-medium text-[#0F1111] hover:bg-[#F7F8F8]">
                                    No
                                  </button>
                                </div>
                                <Link to="/contact" className="text-[12px] text-[#007185] hover:text-[#C7511F] hover:underline">
                                  Need more help?
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            {/* Contact Section - Takes 1 col */}
            <section>
              <div className="overflow-hidden rounded-[8px] border border-[#DDD] bg-white shadow-sm">
                <div className="bg-gradient-to-br from-[#232F3E] to-[#37475A] px-5 py-5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF9900]">
                      <Shield className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-bold text-white">
                        Contact Us
                      </h2>
                      <p className="text-[12px] text-[#FFF]/80">
                        We're here to help
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4">
                  {contactOptions.map((opt, idx) => (
                    <Link
                      key={opt.title}
                      to={opt.link}
                      className={`group relative mb-3 flex items-center gap-3 rounded-[8px] border border-[#DDD] bg-white p-4 transition-all hover:border-[#FF9900] hover:shadow-md ${
                        idx === 0 ? "border-[#FF9900] shadow-sm" : ""
                      }`}
                    >
                      {opt.badge && (
                        <span className={`absolute -top-2 right-3 rounded-full px-2 py-0.5 text-[10px] font-bold ${opt.badgeColor}`}>
                          {opt.badge}
                        </span>
                      )}
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#F3F3F3] text-[#232F3E] transition-colors group-hover:bg-[#FFF4E4] group-hover:text-[#FF9900]">
                        {opt.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold text-[#0F1111]">
                          {opt.title}
                        </p>
                        <p className="text-[12px] text-[#565959]">
                          {opt.desc}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#888] transition-transform group-hover:translate-x-1 group-hover:text-[#FF9900]" />
                    </Link>
                  ))}

                  {/* Info Card */}
                  <div className="mt-4 rounded-[8px] bg-gradient-to-r from-[#FFF9E6] to-[#FFF4E4] p-4">
                    <div className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 text-[#B12704]" />
                      <div>
                        <p className="text-[12px] font-bold text-[#0F1111]">
                          Average wait time
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#565959]">
                          Chat: 2 minutes • Phone: 5 minutes
                        </p>
                        <p className="mt-2 text-[11px] text-[#565959]">
                          Have your order ID ready for faster service
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ── Bottom Links Bar ── */}
          <div className="mt-8 overflow-hidden rounded-[8px] border border-[#DDD] bg-gradient-to-r from-[#FAFAFA] to-[#F3F3F3] p-5 shadow-sm">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div>
                <h3 className="text-[15px] font-bold text-[#0F1111]">
                  Didn't find what you need?
                </h3>
                <p className="mt-1 text-[13px] text-[#565959]">
                  Browse all help pages or contact our support team
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: "All Help Pages", to: "/help/all" },
                  { label: "Your Orders", to: "/orders" },
                  { label: "Contact Support", to: "/contact" },
                ].map((link, idx) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className={`rounded-[6px] border px-4 py-2 text-[13px] font-medium shadow-sm transition-all ${
                      idx === 2
                        ? "border-[#FF9900] bg-[#FFD814] text-[#0F1111] hover:bg-[#F7CA00]"
                        : "border-[#D5D9D9] bg-white text-[#0F1111] hover:border-[#888] hover:bg-[#F7F8F8]"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;