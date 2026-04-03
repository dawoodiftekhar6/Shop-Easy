import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  MapPin,
  Phone,
} from "lucide-react";

/* ───────────────── data ───────────────── */
const footerColumns = {
  getToKnowUs: {
    title: "Get to Know Us",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Careers", to: "/careers" },
      { label: "Press Releases", to: "/press" },
      { label: "Shopping Portal Cares", to: "/cares" },
      { label: "Gift a Smile", to: "/gift" },
    ],
  },
  connectWithUs: {
    title: "Connect with Us",
    links: [
      { label: "Facebook", to: "https://facebook.com", external: true },
      { label: "Twitter", to: "https://twitter.com", external: true },
      { label: "Instagram", to: "https://instagram.com", external: true },
      { label: "YouTube", to: "https://youtube.com", external: true },
    ],
  },
  makeMoney: {
    title: "Make Money with Us",
    links: [
      { label: "Sell on Shopping Portal", to: "/sell" },
      { label: "Sell under New Brand", to: "/new-brand" },
      { label: "Become an Affiliate", to: "/affiliate" },
      { label: "Advertise Your Products", to: "/advertise" },
      { label: "Shopping Portal Global Selling", to: "/global" },
    ],
  },
  letUsHelp: {
    title: "Let Us Help You",
    links: [
      { label: "Your Account", to: "/account" },
      { label: "Returns Centre", to: "/returns" },
      { label: "100% Purchase Protection", to: "/protection" },
      { label: "Shopping Portal App Download", to: "/app" },
      { label: "Help", to: "/help" },
    ],
  },
};

const paymentMethods = [
  { name: "Visa", bg: "#1A1F71", text: "white" },
  { name: "Mastercard", bg: "#EB001B", text: "white" },
  { name: "Rupay", bg: "#097252", text: "white" },
  { name: "UPI", bg: "#4CAF50", text: "white" },
  { name: "GPay", bg: "#4285F4", text: "white" },
  { name: "PhonePe", bg: "#5F259F", text: "white" },
  { name: "Paytm", bg: "#00B9F5", text: "white" },
  { name: "COD", bg: "#FF9800", text: "white" },
];

const bottomLinks = [
  { label: "Conditions of Use", to: "/terms" },
  { label: "Privacy Notice", to: "/privacy" },
  { label: "Interest-Based Ads", to: "/ads" },
];

/* ───────────────── component ───────────────── */
const Footer: React.FC = () => {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    console.log("Subscribe:", email);
    setSubscribed(true);
    setEmail("");
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="w-full">
      {/* ── Main Links Section ── */}
      <div className="bg-[#232F3E]">
        <div className="mx-auto max-w-[1300px] px-4 py-10 sm:px-6">
          <div className="grid grid-cols-2 gap-8 sm:gap-6 md:grid-cols-4 lg:grid-cols-5">
            {/* Columns */}
            {Object.values(footerColumns).map((col) => (
              <div key={col.title}>
                <h4 className="mb-3 text-[15px] font-bold text-white">
                  {col.title}
                </h4>
                <ul className="space-y-2">
                  {col.links.map((link) => {
                    const isExt = "external" in link && link.external;
                    return (
                      <li key={link.label}>
                        {isExt ? (
                          <a
                            href={link.to}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[13px] leading-relaxed text-[#DDDDDD] transition-colors hover:text-white hover:underline"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            to={link.to}
                            className="text-[13px] leading-relaxed text-[#DDDDDD] transition-colors hover:text-white hover:underline"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {/* Newsletter Column */}
            <div className="col-span-2 md:col-span-4 lg:col-span-1">
              <h4 className="mb-3 text-[15px] font-bold text-white">
                Stay Updated
              </h4>
              <p className="mb-3 text-[13px] leading-relaxed text-[#DDDDDD]">
                Subscribe for exclusive deals, new arrivals &amp; more.
              </p>

              {subscribed ? (
                <div className="flex items-center gap-2 rounded-md border border-[#067D62] bg-[#067D62]/10 px-3 py-2.5">
                  <svg
                    className="h-4 w-4 shrink-0 text-[#067D62]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span className="text-[13px] font-medium text-[#067D62]">
                    You're subscribed!
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
                  <div className="flex overflow-hidden rounded-md border border-[#888C8C] focus-within:border-[#F0C14B] focus-within:ring-2 focus-within:ring-[#F0C14B]/40">
                    <div className="flex items-center bg-[#37475A] px-2.5">
                      <Mail className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your email address"
                      className="flex-1 bg-[#37475A] px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-md bg-gradient-to-b from-[#f7dfa5] to-[#f0c14b] px-4 py-2 text-[13px] font-medium text-[#0F1111] shadow-sm transition-all hover:from-[#f5d78e] hover:to-[#ddb347] active:from-[#f0c14b] active:to-[#c7a23c]"
                  >
                    Subscribe
                  </button>
                </form>
              )}

              {/* Contact info */}
              <div className="mt-5 space-y-2">
                <a
                  href="tel:+911800000000"
                  className="flex items-center gap-2 text-[13px] text-[#DDDDDD] transition-colors hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5" />
                  1800-000-0000
                </a>
                <a
                  href="mailto:help@shoppingportal.com"
                  className="flex items-center gap-2 text-[13px] text-[#DDDDDD] transition-colors hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5" />
                  help@shoppingportal.com
                </a>
                <span className="flex items-center gap-2 text-[13px] text-[#DDDDDD]">
                  <MapPin className="h-3.5 w-3.5" />
                  India
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Divider ── */}
        <div className="border-t border-[#3B4859]" />

        {/* ── Brand + Payment + Bottom ── */}
        <div className="bg-[#232F3E]">
          <div className="mx-auto max-w-[1300px] px-4 py-8 sm:px-6">
            {/* Brand center */}
            <div className="mb-6 flex flex-col items-center gap-3">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF9900] to-[#FF6600]">
                  <svg
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                </div>
                <span className="text-xl font-bold text-white">
                  Shopping<span className="text-[#FF9900]">Portal</span>
                </span>
              </Link>
            </div>

            {/* Payment Methods */}
            <div className="mb-6 flex flex-col items-center gap-3">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Payment Methods
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {paymentMethods.map((pm) => (
                  <span
                    key={pm.name}
                    className="inline-flex items-center justify-center rounded px-3 py-1.5 text-[11px] font-bold tracking-wide shadow-sm"
                    style={{
                      backgroundColor: pm.bg,
                      color: pm.text,
                      minWidth: "56px",
                    }}
                  >
                    {pm.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Very Bottom Bar ── */}
        <div className="bg-[#131A22]">
          <div className="mx-auto flex max-w-[1300px] flex-col items-center gap-3 px-4 py-4 sm:flex-row sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {bottomLinks.map((link, i) => (
                <React.Fragment key={link.label}>
                  <Link
                    to={link.to}
                    className="text-[12px] text-[#DDDDDD] transition-colors hover:text-white hover:underline"
                  >
                    {link.label}
                  </Link>
                  {i < bottomLinks.length - 1 && (
                    <span className="text-[#3B4859]">|</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;