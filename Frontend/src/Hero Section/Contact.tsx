import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAppSelector } from "../Hooks/Hook";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageSquareText,
  LocateFixed,
  ExternalLink,
  RefreshCw,
  ArrowLeft,
  Globe,
  Clock,
  CheckCircle2,
  Navigation,
  Zap,
  HelpCircle,
  ChevronRight,
} from "lucide-react";

type FormState = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type GeoState = {
  lat: number;
  lon: number;
  accuracy?: number;
};

const Contact = () => {
  const user = useAppSelector((state) => state.auth.user);

  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [focusedField, setFocusedField] = useState<string>("");

  const [geo, setGeo] = useState<GeoState | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string>("");

  const formRef = useRef<HTMLFormElement>(null);

  const userFullName = useMemo(() => {
    const first = user?.firstName?.trim?.() || "";
    const last = user?.lastName?.trim?.() || "";
    return `${first} ${last}`.trim();
  }, [user]);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      name: prev.name || userFullName || "",
      email: prev.email || user?.email || "",
    }));
  }, [userFullName, user?.email]);

  const onChange =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSent(false);

    await new Promise((r) => setTimeout(r, 1200));

    setSending(false);
    setSent(true);
    setForm({
      name: userFullName || "",
      email: user?.email || "",
      subject: "",
      message: "",
    });

    setTimeout(() => setSent(false), 5000);
  };

  const requestLocation = () => {
    setGeoError("");

    if (!("geolocation" in navigator)) {
      setGeoError("Geolocation is not supported in this browser.");
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setIsLocating(false);
      },
      (err) => {
        setGeoError(err.message || "Unable to fetch your location.");
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30_000,
      }
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  const osmEmbedUrl = useMemo(() => {
    if (!geo) return "";
    const { lat, lon } = geo;
    const delta = 0.008;
    const left = lon - delta;
    const right = lon + delta;
    const top = lat + delta;
    const bottom = lat - delta;

    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
      `${left},${bottom},${right},${top}`
    )}&layer=mapnik&marker=${encodeURIComponent(`${lat},${lon}`)}`;
  }, [geo]);

  const googleMapsUrl = useMemo(() => {
    if (!geo) return "";
    return `https://www.google.com/maps?q=${geo.lat},${geo.lon}`;
  }, [geo]);

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Breadcrumb Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700 hover:underline">
              Home
            </Link>
            <ChevronRight className="h-4 w-4 text-gray-400" />
            <span className="text-gray-500">Contact Us</span>
          </nav>
        </div>
      </div>

      {/* Page Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl text-gray-900">Contact Us</h1>
              <p className="mt-1 text-sm text-gray-500">
                We're here to help. Send us a message and we'll respond within 24 hours.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Quick Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { icon: Zap, label: "Response Time", value: "Under 24 hours", color: "text-yellow-600", bg: "bg-yellow-50" },
            { icon: Globe, label: "Coverage", value: "Worldwide Support", color: "text-blue-600", bg: "bg-blue-50" },
            { icon: Clock, label: "Availability", value: "24/7 Support", color: "text-green-600", bg: "bg-green-50" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-gray-900">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Form Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Form */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                    <MessageSquareText className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-lg text-gray-900">Send us a Message</h2>
                    <p className="text-sm text-gray-500">Fill out the form below and we'll get back to you</p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-6">
                {/* Success Message */}
                {sent && (
                  <div className="mb-6 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4">
                    <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-600" />
                    <div>
                      <p className="text-sm text-green-800">Message sent successfully!</p>
                      <p className="mt-1 text-sm text-green-600">
                        Thank you for reaching out. We'll respond within 24 hours.
                      </p>
                    </div>
                  </div>
                )}

                <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm text-gray-700">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={form.name}
                        onChange={onChange("name")}
                        onFocus={() => setFocusedField("name")}
                        onBlur={() => setFocusedField("")}
                        required
                        placeholder="Enter your full name"
                        className={`mt-1.5 w-full rounded-lg border px-4 py-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 ${
                          focusedField === "name"
                            ? "border-blue-500 ring-1 ring-blue-500"
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm text-gray-700">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={form.email}
                        onChange={onChange("email")}
                        onFocus={() => setFocusedField("email")}
                        onBlur={() => setFocusedField("")}
                        required
                        type="email"
                        placeholder="you@example.com"
                        className={`mt-1.5 w-full rounded-lg border px-4 py-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 ${
                          focusedField === "email"
                            ? "border-blue-500 ring-1 ring-blue-500"
                            : "border-gray-300 hover:border-gray-400"
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={form.subject}
                      onChange={onChange("subject")}
                      onFocus={() => setFocusedField("subject")}
                      onBlur={() => setFocusedField("")}
                      required
                      placeholder="What is this regarding?"
                      className={`mt-1.5 w-full rounded-lg border px-4 py-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 ${
                        focusedField === "subject"
                          ? "border-blue-500 ring-1 ring-blue-500"
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-700">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={form.message}
                      onChange={onChange("message")}
                      onFocus={() => setFocusedField("message")}
                      onBlur={() => setFocusedField("")}
                      required
                      rows={5}
                      placeholder="Write your message here..."
                      className={`mt-1.5 w-full resize-none rounded-lg border px-4 py-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 ${
                        focusedField === "message"
                          ? "border-blue-500 ring-1 ring-blue-500"
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                    />
                    <p className="mt-1.5 text-right text-xs text-gray-400">
                      {form.message.length}/1000 characters
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-6 py-3 text-sm text-gray-900 transition-colors hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {sending ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Send Message
                        </>
                      )}
                    </button>
                    <Link
                      to="/shop"
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to Shop
                    </Link>
                  </div>
                </form>
              </div>
            </div>

            {/* FAQ Section */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <HelpCircle className="h-5 w-5 text-gray-600" />
                  <h3 className="text-gray-900">Frequently Asked Questions</h3>
                </div>
              </div>
              <div className="divide-y divide-gray-100">
                {[
                  {
                    q: "How long does it take to get a response?",
                    a: "We typically respond within 24 hours during business days.",
                  },
                  {
                    q: "Can I track my support request?",
                    a: "Yes, you'll receive an email confirmation with a ticket number.",
                  },
                  {
                    q: "What information should I include?",
                    a: "Please include your order number (if applicable) and a detailed description of your issue.",
                  },
                ].map((faq, idx) => (
                  <div key={idx} className="p-4 sm:px-6">
                    <p className="text-sm text-gray-900">{faq.q}</p>
                    <p className="mt-1 text-sm text-gray-500">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Information */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4">
                <h3 className="text-gray-900">Contact Information</h3>
              </div>
              <div className="p-4 space-y-4">
                {/* Email */}
                <div className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100">
                    <Mail className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="truncate text-sm text-gray-900">
                      {user?.email || "support@example.com"}
                    </p>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-green-100">
                    <Phone className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="truncate text-sm text-gray-900">
                      {user?.contact || "+91 1234567890"}
                    </p>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-purple-100">
                    <MapPin className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-500">Your Location</p>
                    {geo ? (
                      <>
                        <p className="text-sm text-gray-900">
                          {geo.lat.toFixed(5)}, {geo.lon.toFixed(5)}
                        </p>
                        {geo.accuracy != null && (
                          <p className="text-xs text-gray-400">
                            Accuracy: ±{Math.round(geo.accuracy)}m
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-900">
                        {isLocating ? (
                          <span className="flex items-center gap-1.5">
                            <RefreshCw className="h-3 w-3 animate-spin" />
                            Detecting...
                          </span>
                        ) : (
                          "Not available"
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Location Buttons */}
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={requestLocation}
                    disabled={isLocating}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                  >
                    {isLocating ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Detecting Location...
                      </>
                    ) : (
                      <>
                        <LocateFixed className="h-4 w-4" />
                        Detect My Location
                      </>
                    )}
                  </button>

                  {geo && (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      <Navigation className="h-4 w-4" />
                      Open in Google Maps
                    </a>
                  )}
                </div>

                {/* Geo Error */}
                {geoError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                    <p className="text-sm text-red-700">{geoError}</p>
                    <p className="mt-1 text-xs text-red-500">
                      Location requires HTTPS and browser permission.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Map Section */}
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-gray-600" />
                  <span className="text-sm text-gray-900">Your Location</span>
                </div>
                {geo && (
                  <span className="flex items-center gap-1.5 rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                    Pinned
                  </span>
                )}
              </div>

              {geo ? (
                <div>
                  <iframe
                    title="Current location map"
                    src={osmEmbedUrl}
                    className="h-48 w-full"
                    loading="lazy"
                    style={{ border: 0 }}
                  />
                  <div className="border-t border-gray-200 px-4 py-3">
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      View larger map
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex h-48 flex-col items-center justify-center gap-3 bg-gray-50 px-6 text-center">
                  {isLocating ? (
                    <>
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
                      <p className="text-sm text-gray-600">Detecting location...</p>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-8 w-8 text-gray-400" />
                      <p className="text-sm text-gray-600">Location not available</p>
                      <button
                        type="button"
                        onClick={requestLocation}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white transition-colors hover:bg-blue-700"
                      >
                        <LocateFixed className="h-3 w-3" />
                        Enable Location
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-3">
                <h3 className="text-sm text-gray-900">Quick Links</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {[
                  { label: "Help Center", to: "/help", icon: HelpCircle },
                  { label: "Track Order", to: "/orders", icon: MapPin },
                  { label: "Returns & Refunds", to: "/help/returns", icon: RefreshCw },
                ].map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="flex items-center justify-between p-4 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <link.icon className="h-4 w-4 text-gray-500" />
                      <span>{link.label}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 border-t border-gray-200 pt-6 text-center">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} Your Store. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Contact;