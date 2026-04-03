import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../Hooks/Hook";
import { logout } from "../redux/authSlice";

/* ───────────────────────── data ───────────────────────── */

const navLinks = [
  { label: "Home", to: "/" },
  { label: "Today's Deals", to: "/deals" },
  { label: "New Arrivals", to: "/new-arrivals" },
  { label: "Best Sellers", to: "/best-sellers" },
  { label: "Shop", to: "/shop" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "Help", to: "/help" },
];

const categories = [
  { label: "All Departments", icon: "🔍", to: "/shop" },
  { label: "Electronics", icon: "📱", to: "/shop?cat=electronics" },
  { label: "Fashion", icon: "👗", to: "/shop?cat=fashion" },
  { label: "Home & Kitchen", icon: "🏠", to: "/shop?cat=home" },
  { label: "Beauty & Health", icon: "💄", to: "/shop?cat=beauty" },
  { label: "Sports & Outdoors", icon: "⚽", to: "/shop?cat=sports" },
  { label: "Books", icon: "📚", to: "/shop?cat=books" },
  { label: "Toys & Games", icon: "🎮", to: "/shop?cat=toys" },
  { label: "Groceries", icon: "🛒", to: "/shop?cat=groceries" },
  { label: "Automotive", icon: "🚗", to: "/shop?cat=automotive" },
];

const trendingSearches = [
  "Wireless Earbuds",
  "Laptop Bags",
  "Smart Watch",
  "Running Shoes",
  "Phone Cases",
];

type BottomIconKey = "home" | "shop" | "cart" | "heart" | "user";

type CartItem = {
  quantity?: number;
};

type DeliveryInfo = {
  title: string;
  value: string;
};

type SavedAddress = {
  _id?: string;
  label?: string;
  address?: string;
  contactNumber?: string;
  alternateContactNumber?: string;
};

type AuthUserLite = {
  firstName?: string;
  lastName?: string;
  contact?: string;
  email?: string;
  address?: string;
  addresses?: SavedAddress[];
  role?: string;
};

const shortenText = (text: string, max = 34) => {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max)}...` : text;
};

const getSavedDeliveryAddress = (user?: AuthUserLite | null) => {
  const listedAddress = Array.isArray(user?.addresses)
    ? user.addresses.find(
        (item) => typeof item?.address === "string" && item.address.trim()
      )?.address?.trim() || ""
    : "";

  const singleAddress =
    typeof user?.address === "string" ? user.address.trim() : "";

  return listedAddress || singleAddress || "";
};

/* ───────────────────────── component ──────────────────── */

const Header: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchFocused, setMobileSearchFocused] = useState(false);
  const [accountHover, setAccountHover] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState("All");
  const [deliveryInfo, setDeliveryInfo] = useState<DeliveryInfo>({
    title: "Deliver to",
    value: "Detecting location...",
  });

  const accountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const catRef = useRef<HTMLDivElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchBoxRef = useRef<HTMLDivElement | null>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const cartItems = useAppSelector((s) => (s.cart?.items ?? []) as CartItem[]);
  const cartCount = cartItems.length;
  const totalQty = cartItems.reduce(
    (sum, item) => sum + (item.quantity ?? 1),
    0
  );

  const user = useAppSelector((s) => s.auth?.user) as AuthUserLite | null;
  const token = useAppSelector((s) => s.auth?.token);
  const isLoggedIn = Boolean(user && token);

  const firstName = user?.firstName?.trim() ?? "";
  const lastName = user?.lastName?.trim() ?? "";
  const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
  const displayName = fullName || firstName || "User";

  /* ── side effects ── */

  useEffect(() => {
    setDrawerOpen(false);
    setAccountHover(false);
    setCatOpen(false);
    setSearchFocused(false);
    setMobileSearchFocused(false);
  }, [location.pathname]);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 2);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (catRef.current && !catRef.current.contains(t)) {
        setCatOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(t)) {
        setSearchFocused(false);
      }
      if (
        mobileSearchBoxRef.current &&
        !mobileSearchBoxRef.current.contains(t)
      ) {
        setMobileSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    return () => {
      if (accountTimer.current) {
        clearTimeout(accountTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const savedAddress = getSavedDeliveryAddress(user);

    if (savedAddress) {
      setDeliveryInfo({
        title: "Deliver to",
        value: shortenText(savedAddress),
      });
      return;
    }

    if (typeof window === "undefined" || !navigator.geolocation) {
      setDeliveryInfo({
        title: "Deliver to",
        value: "Location unavailable",
      });
      return;
    }

    setDeliveryInfo({
      title: "Deliver to current location",
      value: "Detecting location...",
    });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                Accept: "application/json",
              },
            }
          );

          if (!response.ok) {
            throw new Error("Failed to fetch location");
          }

          const data = await response.json();
          const addr = data?.address || {};

          const readableLocation = [
            addr.suburb ||
              addr.neighbourhood ||
              addr.city_district ||
              addr.village ||
              addr.town ||
              addr.city,
            addr.state,
            addr.postcode,
          ]
            .filter(Boolean)
            .join(", ");

          if (!cancelled) {
            setDeliveryInfo({
              title: "Deliver to current location",
              value: shortenText(readableLocation || "Current location"),
            });
          }
        } catch {
          if (!cancelled) {
            setDeliveryInfo({
              title: "Deliver to",
              value: "Current location",
            });
          }
        }
      },
      () => {
        if (!cancelled) {
          setDeliveryInfo({
            title: "Deliver to",
            value: "Location unavailable",
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      }
    );

    return () => {
      cancelled = true;
    };
  }, [user]);

  /* ── helpers ── */

  const handleLogout = useCallback(() => {
    dispatch(logout());
    setAccountHover(false);
    setDrawerOpen(false);
    navigate("/");
  }, [dispatch, navigate]);

  const goSearch = useCallback(
    (term?: string) => {
      const q = (term ?? query).trim();
      if (!q) return;
      setQuery(q);
      setSearchFocused(false);
      setMobileSearchFocused(false);
      setDrawerOpen(false);
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    },
    [query, navigate]
  );

  const onAccountEnter = () => {
    if (accountTimer.current) clearTimeout(accountTimer.current);
    setAccountHover(true);
  };

  const onAccountLeave = () => {
    accountTimer.current = setTimeout(() => {
      setAccountHover(false);
    }, 250);
  };

  /* ───────────────────────── JSX ──────────────────────── */

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-shadow duration-300 ${
          scrolled ? "shadow-xl shadow-black/10" : ""
        }`}
      >
        <div className="hidden bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 lg:block">
          <div className="mx-auto flex max-w-[1500px] items-center justify-center gap-3 px-4 py-1.5">
            <span className="animate-pulse text-sm">🔥</span>
            <p className="text-xs font-bold tracking-wide text-white sm:text-sm">
              MEGA SALE — Flat 40-70% OFF on Thousands of Products!
            </p>
            <Link
              to="/deals"
              className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/30"
            >
              Shop Now →
            </Link>
          </div>
        </div>

        <div className="bg-[#131921]">
          <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-3 py-2 lg:gap-4 lg:px-4">
            <Link
              to="/"
              className="group flex shrink-0 items-end gap-0.5 rounded border border-transparent px-2 py-1.5 transition-colors hover:border-white"
            >
              <span className="text-[22px] font-black tracking-tight text-white lg:text-[26px]">
                shop
              </span>
              <span className="mb-0.5 text-[22px] font-black tracking-tight text-amber-400 lg:text-[26px]">
                easy
              </span>
              <span className="mb-1 text-[8px] font-semibold tracking-widest text-slate-400">
                .in
              </span>
            </Link>

            <button className="hidden shrink-0 items-center gap-1.5 rounded border border-transparent px-2 py-1.5 transition-colors hover:border-white xl:flex">
              <svg
                viewBox="0 0 24 24"
                className="mt-3 h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>

              <div className="flex max-w-[180px] flex-col text-left leading-tight">
                <span className="text-[11px] text-slate-400">
                  {deliveryInfo.title}
                </span>
                <span className="truncate text-[13px] font-bold text-white">
                  {deliveryInfo.value}
                </span>
              </div>
            </button>

            <div
              ref={searchBoxRef}
              className="relative hidden min-w-0 flex-1 lg:flex"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  goSearch();
                }}
                className="flex w-full"
              >
                <div ref={catRef} className="relative hidden md:block">
                  <button
                    type="button"
                    onClick={() => setCatOpen((prev) => !prev)}
                    className="flex h-[44px] items-center gap-1 rounded-l-md bg-[#e6e6e6] px-3 text-[13px] font-medium text-slate-700 transition-colors hover:bg-[#d5d5d5]"
                  >
                    <span className="max-w-[90px] truncate">
                      {selectedCat}
                    </span>
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                        catOpen ? "rotate-180" : ""
                      }`}
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>

                  {catOpen && (
                    <div className="absolute left-0 top-full z-[60] mt-1 w-64 rounded-lg border border-slate-200 bg-white py-1 shadow-2xl">
                      {categories.map((c) => {
                        const currentLabel =
                          c.label === "All Departments" ? "All" : c.label;
                        return (
                          <button
                            key={c.label}
                            type="button"
                            onClick={() => {
                              setSelectedCat(currentLabel);
                              setCatOpen(false);
                            }}
                            className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] transition-colors hover:bg-amber-50 ${
                              currentLabel === selectedCat
                                ? "bg-amber-50 font-bold text-amber-700"
                                : "text-slate-700"
                            }`}
                          >
                            <span className="text-lg leading-none">
                              {c.icon}
                            </span>
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search ShopEasy"
                  className={`h-[44px] w-full border-y-2 bg-white px-4 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none md:rounded-none ${
                    searchFocused ? "border-amber-500" : "border-transparent"
                  } rounded-l-md md:rounded-l-none`}
                />

                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-[52px] top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4"
                    >
                      <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                    </svg>
                  </button>
                )}

                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-[44px] w-[48px] shrink-0 items-center justify-center rounded-r-md bg-amber-400 transition-colors hover:bg-amber-500"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[22px] w-[22px] text-slate-900"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                </button>
              </form>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-full z-[60] mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
                  {query.trim() ? (
                    <button
                      type="button"
                      onMouseDown={() => goSearch()}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4 shrink-0 text-slate-400"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="truncate text-sm text-slate-700">
                        {query}
                      </span>
                      <span className="ml-auto shrink-0 text-[11px] font-bold text-amber-600">
                        ENTER ↵
                      </span>
                    </button>
                  ) : (
                    <div className="p-3">
                      <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Trending Searches
                      </p>
                      {trendingSearches.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onMouseDown={() => goSearch(t)}
                          className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className="h-3.5 w-3.5 shrink-0 text-amber-500"
                          >
                            <path
                              fillRule="evenodd"
                              d="M12.577 4.878a.75.75 0 0 1 .919-.53l4.78 1.281a.75.75 0 0 1 .531.919l-1.281 4.78a.75.75 0 0 1-1.449-.387l.81-3.022a19.407 19.407 0 0 0-5.594 5.203.75.75 0 0 1-1.139.093L7 10.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06l5.25-5.25a.75.75 0 0 1 1.06 0l3.042 3.042a20.923 20.923 0 0 1 5.166-4.486l-2.756-.739a.75.75 0 0 1-.53-.919l.125-.434Z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-0.5 lg:ml-0 lg:gap-1">
              <div
                ref={accountRef}
                className="relative hidden sm:block"
                onMouseEnter={onAccountEnter}
                onMouseLeave={onAccountLeave}
              >
                <button
                  className="flex items-center rounded border border-transparent px-2 py-1 hover:border-white"
                  onClick={() =>
                    !isLoggedIn
                      ? navigate("/login")
                      : setAccountHover((p) => !p)
                  }
                >
                  <div className="flex flex-col text-left leading-tight">
                    <span className="text-[11px] text-slate-300">
                      Hello, {isLoggedIn ? displayName : "sign in"}
                    </span>
                    <span className="flex items-center text-[13px] font-bold text-white">
                      Account &amp; Lists
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="ml-0.5 h-3 w-3 text-slate-400"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                  </div>
                </button>

                {accountHover && (
                  <div
                    className="absolute right-0 top-full z-[60] w-[340px] rounded-b-lg border border-t-0 border-slate-200 bg-white shadow-2xl"
                    onMouseEnter={onAccountEnter}
                    onMouseLeave={onAccountLeave}
                  >
                    <div className="absolute -top-2 right-14 h-4 w-4 rotate-45 border-l border-t border-slate-200 bg-white" />

                    {!isLoggedIn ? (
                      <div className="relative p-5 text-center">
                        <Link
                          to="/login"
                          className="inline-block w-52 rounded-lg bg-gradient-to-b from-amber-300 to-amber-400 py-2 text-sm font-bold text-slate-900 shadow-sm transition-all hover:from-amber-400 hover:to-amber-500"
                        >
                          Sign in
                        </Link>
                        <p className="mt-3 text-xs text-slate-500">
                          New customer?{" "}
                          <Link
                            to="/register"
                            className="font-semibold text-blue-600 hover:text-amber-600 hover:underline"
                          >
                            Start here.
                          </Link>
                        </p>
                      </div>
                    ) : (
                      <div className="relative p-5">
                        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-lg font-extrabold text-white shadow">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">
                              {displayName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {user?.email}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="border-t border-slate-100" />

                    <div className="grid grid-cols-2 divide-x divide-slate-100">
                      <div className="space-y-1 p-4">
                        <h4 className="mb-2 text-[13px] font-extrabold text-slate-900">
                          Your Lists
                        </h4>
                        {[
                          { label: "Wish List", to: "/wishlist" },
                          { label: "Shopping List", to: "/lists" },
                        ].map((l) => (
                          <Link
                            key={l.to}
                            to={l.to}
                            className="block text-[13px] text-slate-600 hover:text-amber-600 hover:underline"
                          >
                            {l.label}
                          </Link>
                        ))}
                      </div>

                      <div className="space-y-1 p-4">
                        <h4 className="mb-2 text-[13px] font-extrabold text-slate-900">
                          Your Account
                        </h4>
                        {[
                          { label: "Your Account", to: "/account" },
                          { label: "Your Orders", to: "/orders" },
                          { label: "Your Reviews", to: "/reviews" },
                          { label: "Help Center", to: "/help" },
                        ].map((l) => (
                          <Link
                            key={l.to}
                            to={l.to}
                            className="block text-[13px] text-slate-600 hover:text-amber-600 hover:underline"
                          >
                            {l.label}
                          </Link>
                        ))}
                        {isLoggedIn && (
                          <button
                            onClick={handleLogout}
                            className="mt-1 block text-[13px] font-semibold text-red-600 hover:underline"
                          >
                            Sign Out
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/orders"
                className="hidden rounded border border-transparent px-2 py-1 hover:border-white lg:block"
              >
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-[11px] text-slate-300">Returns</span>
                  <span className="text-[13px] font-bold text-white">
                    &amp; Orders
                  </span>
                </div>
              </Link>

              <Link
                to="/cart"
                className="relative flex items-end gap-1 rounded border border-transparent px-2 py-1 hover:border-white"
              >
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-[30px] w-[30px] text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[15px] font-extrabold leading-none text-amber-400">
                    {totalQty > 99 ? "99⁺" : totalQty}
                  </span>
                </div>
                <span className="mb-0.5 hidden text-[13px] font-bold text-white lg:block">
                  Cart
                </span>
              </Link>

              <button
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="flex h-10 w-10 items-center justify-center rounded border border-transparent text-white hover:border-white lg:hidden"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>

          <div className="px-3 pb-3 pt-0 lg:hidden">
            <div ref={mobileSearchBoxRef} className="relative">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  goSearch();
                }}
                className="flex overflow-hidden rounded-lg shadow-lg shadow-black/20"
              >
                <div className="relative flex flex-1">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4 text-slate-400"
                    >
                      <path
                        fillRule="evenodd"
                        d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setMobileSearchFocused(true)}
                    placeholder="Search ShopEasy"
                    className="h-[42px] w-full rounded-l-lg bg-white pl-10 pr-10 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4"
                      >
                        <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                      </svg>
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-[42px] w-[46px] shrink-0 items-center justify-center rounded-r-lg bg-gradient-to-b from-amber-400 to-amber-500 transition-colors hover:from-amber-500 hover:to-amber-600"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 text-slate-900"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </svg>
                </button>
              </form>

              {mobileSearchFocused && (
                <div className="absolute left-0 right-0 top-full z-[60] mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
                  {query.trim() ? (
                    <button
                      type="button"
                      onMouseDown={() => goSearch()}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4 shrink-0 text-slate-400"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="truncate text-sm text-slate-700">
                        {query}
                      </span>
                      <span className="ml-auto shrink-0 text-[11px] font-bold text-amber-600">
                        Search
                      </span>
                    </button>
                  ) : (
                    <div className="p-3">
                      <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Trending Searches
                      </p>
                      {trendingSearches.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onMouseDown={() => goSearch(t)}
                          className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className="h-3.5 w-3.5 shrink-0 text-amber-500"
                          >
                            <path
                              fillRule="evenodd"
                              d="M12.577 4.878a.75.75 0 0 1 .919-.53l4.78 1.281a.75.75 0 0 1 .531.919l-1.281 4.78a.75.75 0 0 1-1.449-.387l.81-3.022a19.407 19.407 0 0 0-5.594 5.203.75.75 0 0 1-1.139.093L7 10.06l-4.72 4.72a.75.75 0 0 1-1.06-1.06l5.25-5.25a.75.75 0 0 1 1.06 0l3.042 3.042a20.923 20.923 0 0 1 5.166-4.486l-2.756-.739a.75.75 0 0 1-.53-.919l.125-.434Z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hidden bg-[#232f3e] lg:block">
          <div className="mx-auto max-w-[1500px] px-4">
            <div className="flex w-full items-center">
              <button
                onClick={() => setDrawerOpen(true)}
                className="flex shrink-0 items-center gap-1.5 rounded px-3 py-[7px] text-[13px] font-bold text-white transition-colors hover:bg-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-[18px] w-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                All
              </button>

              <nav className="flex flex-1 items-center">
                {navLinks.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.to === "/"}
                    className={({ isActive }) =>
                      `flex flex-1 items-center justify-center whitespace-nowrap rounded py-[7px] text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-white/15 text-white"
                          : "text-slate-200 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    {n.label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 ${
          drawerOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/60"
          onClick={() => setDrawerOpen(false)}
        />

        <aside
          className={`absolute bottom-0 left-0 top-0 w-[85vw] max-w-[365px] transform overflow-y-auto bg-white transition-transform duration-300 ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="sticky top-0 z-10 flex items-center gap-3 bg-[#232f3e] px-5 py-3.5">
            {isLoggedIn ? (
              <>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 font-bold text-white">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <span className="text-[15px] font-bold text-white">
                  Hello, {displayName}
                </span>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-500">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 21a8 8 0 1 0-16 0" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <span className="text-[15px] font-bold text-white">
                  Hello, Sign in
                </span>
              </Link>
            )}

            <button
              onClick={() => setDrawerOpen(false)}
              className="ml-auto rounded-full p-1 text-white/70 hover:text-white"
              aria-label="Close"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="border-b border-slate-200 p-4 lg:hidden">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                goSearch();
              }}
              className="flex overflow-hidden rounded-lg border border-slate-300 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-100"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ShopEasy"
                className="h-10 flex-1 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="flex w-10 items-center justify-center bg-amber-400"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 text-slate-900"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </button>
            </form>
          </div>

          <div className="divide-y divide-slate-200">
            <DrawerSection title="Trending">
              {navLinks.slice(1, 5).map((n) => (
                <DrawerLink
                  key={n.to}
                  to={n.to}
                  label={n.label}
                  onClick={() => setDrawerOpen(false)}
                />
              ))}
            </DrawerSection>

            <DrawerSection title="Shop By Category">
              {categories.map((c) => (
                <DrawerLink
                  key={c.to}
                  to={c.to}
                  label={c.label}
                  icon={c.icon}
                  onClick={() => setDrawerOpen(false)}
                />
              ))}
            </DrawerSection>

            <DrawerSection title="Pages">
              {navLinks.slice(4).map((n) => (
                <DrawerLink
                  key={n.to}
                  to={n.to}
                  label={n.label}
                  onClick={() => setDrawerOpen(false)}
                />
              ))}
            </DrawerSection>

            <DrawerSection title="Your Account">
              {[
                { label: "Your Account", to: "/account", ico: "👤" },
                { label: "Your Orders", to: "/orders", ico: "📦" },
                { label: "Your Wishlist", to: "/wishlist", ico: "❤️" },
                { label: "Your Reviews", to: "/reviews", ico: "⭐" },
                { label: "Help & Support", to: "/help", ico: "❓" },
              ].map((l) => (
                <DrawerLink
                  key={l.to}
                  to={l.to}
                  label={l.label}
                  icon={l.ico}
                  onClick={() => setDrawerOpen(false)}
                />
              ))}
            </DrawerSection>

            {isLoggedIn && (
              <div className="p-4">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 shadow-[0_-4px_20px_rgb(0,0,0,0.06)] backdrop-blur-xl sm:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around pb-[env(safe-area-inset-bottom,4px)]">
          <BottomTab to="/" label="Home" icon="home" />
          <BottomTab to="/shop" label="Shop" icon="shop" />
          <BottomTab
            to="/cart"
            label="Cart"
            icon="cart"
            badge={cartCount || undefined}
          />
          <BottomTab to="/wishlist" label="Wishlist" icon="heart" />
          <BottomTab
            to={isLoggedIn ? "/account" : "/login"}
            label={isLoggedIn ? "Account" : "Sign in"}
            icon="user"
          />
        </div>
      </nav>
    </>
  );
};

const DrawerSection: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => (
  <div className="py-3">
    <h3 className="px-7 py-2 text-[15px] font-extrabold text-slate-900">
      {title}
    </h3>
    <div>{children}</div>
  </div>
);

const DrawerLink: React.FC<{
  to: string;
  label: string;
  icon?: string;
  onClick?: () => void;
}> = ({ to, label, icon, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className="flex items-center justify-between px-7 py-2.5 text-[14px] text-slate-700 transition-colors hover:bg-slate-50"
  >
    <span className="flex items-center gap-3">
      {icon && <span className="text-base">{icon}</span>}
      {label}
    </span>
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-4 w-4 text-slate-300"
    >
      <path
        fillRule="evenodd"
        d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
        clipRule="evenodd"
      />
    </svg>
  </Link>
);

const bottomIcons: Record<
  BottomIconKey,
  { outline: React.ReactNode; filled: React.ReactNode }
> = {
  home: {
    outline: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M3 9.5 12 3l9 6.5V20a1.5 1.5 0 0 1-1.5 1.5h-4a1 1 0 0 1-1-1v-4.5a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1V20.5a1 1 0 0 1-1 1H4.5A1.5 1.5 0 0 1 3 20V9.5Z" />
      </svg>
    ),
    filled: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="currentColor"
      >
        <path d="M11.47 3.84a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 0 1-.53 1.28h-1.19v7.44a.75.75 0 0 1-.75.75h-3.75a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75v4.5a.75.75 0 0 1-.75.75H5.25a.75.75 0 0 1-.75-.75v-7.44H3.31a.75.75 0 0 1-.53-1.28l8.69-8.69Z" />
      </svg>
    ),
  },
  shop: {
    outline: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
    filled: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M7.5 6v.75H5.513a1.875 1.875 0 0 0-1.865 1.679l-1.263 12A1.875 1.875 0 0 0 4.25 22.5h15.5a1.875 1.875 0 0 0 1.865-2.071l-1.263-12A1.875 1.875 0 0 0 18.487 6.75H16.5V6a4.5 4.5 0 1 0-9 0Zm3 .75V6a1.5 1.5 0 1 1 3 0v.75h-3Zm-3 3a3 3 0 1 0 6 0v-.75h3v.75a6 6 0 0 1-12 0v-.75h3v.75Z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  cart: {
    outline: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    ),
    filled: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="currentColor"
      >
        <path d="M2.25 2.25a.75.75 0 0 0 0 1.5h1.386c.17 0 .318.114.362.278l2.558 9.592a3.752 3.752 0 0 0-2.806 3.63c0 .414.336.75.75.75h15.75a.75.75 0 0 0 0-1.5H5.378A2.25 2.25 0 0 1 7.5 14.25h11.218a.75.75 0 0 0 .725-.563l2.25-8.25A.75.75 0 0 0 20.968 4.5H6.32l-.132-.494A1.875 1.875 0 0 0 4.386 2.75H2.25ZM7.5 19.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />
      </svg>
    ),
  },
  heart: {
    outline: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
    filled: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="currentColor"
      >
        <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 0 1-.383-.218 25.18 25.18 0 0 1-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0 1 12 5.052 5.5 5.5 0 0 1 16.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 0 1-4.244 3.17 15.247 15.247 0 0 1-.383.219l-.022.012-.007.004-.003.001a.752.752 0 0 1-.704 0l-.003-.001Z" />
      </svg>
    ),
  },
  user: {
    outline: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M20 21a8 8 0 1 0-16 0" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    filled: (
      <svg
        viewBox="0 0 24 24"
        className="h-[22px] w-[22px]"
        fill="currentColor"
      >
        <path
          fillRule="evenodd"
          d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
};

const BottomTab: React.FC<{
  to: string;
  label: string;
  icon: BottomIconKey;
  badge?: number;
}> = ({ to, label, icon, badge }) => {
  const icons = bottomIcons[icon];

  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex flex-col items-center justify-center gap-[2px] px-3 py-2 transition-colors ${
          isActive ? "text-amber-600" : "text-slate-500"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative">
            {isActive ? icons.filled : icons.outline}
            {badge != null && badge > 0 && (
              <span className="absolute -right-2.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </span>
          <span className="text-[10px] font-semibold leading-tight">
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
};

export default Header;