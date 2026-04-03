import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  useGetProductsQuery,
  useGetStorefrontSettingsQuery,
} from "./ShopPage";
import { useAppSelector } from "./Hook";
import type {
  AddressUI,
  NewAddressForm,
  PaymentMethod,
  ProductUI,
  SavedAddressUI,
  UserProfile,
} from "../Interface/BuyNow";
import {
  getDeliveryCharge,
  normalizeStorefrontSettings,
} from "../utils/storefront";

const API_URL = "http://localhost:5000";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

const loadScript = (src: string) =>
  new Promise<boolean>((resolve) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const toNumber = (v: number | string | undefined | null): number => {
  if (v === undefined || v === null) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const normalizeImage = (src?: string) => {
  if (!src) return "https://via.placeholder.com/600x600?text=No+Image";
  if (src.startsWith("http")) return src;
  if (src.startsWith("/")) return `${API_URL}${src}`;
  return src;
};

const getProductImage = (p?: ProductUI | null): string => {
  if (!p) return "https://via.placeholder.com/600x600?text=No+Image";
  if (p.image) return normalizeImage(p.image);

  const firstImage = p.images?.[0];
  if (!firstImage) return "https://via.placeholder.com/600x600?text=No+Image";

  if (firstImage.startsWith("http") || firstImage.startsWith("/")) {
    return normalizeImage(firstImage);
  }

  return `${API_URL}/api/products/image/${firstImage}`;
};

const getMrpAndSelling = (p?: ProductUI | null) => {
  if (!p) return { mrp: 0, selling: 0 };

  const hasMrp =
    p.mrp !== undefined && p.mrp !== null && String(p.mrp).trim() !== "";

  const mrp = hasMrp ? toNumber(p.mrp) : toNumber(p.price);
  const selling = hasMrp
    ? toNumber(p.price)
    : toNumber(p.actualPrice ?? p.price);

  return {
    mrp: Number.isFinite(mrp) ? mrp : 0,
    selling: Number.isFinite(selling) ? selling : 0,
  };
};

const getDiscountPct = (p: ProductUI, mrp: number, selling: number) => {
  if (
    p.discount !== undefined &&
    p.discount !== null &&
    String(p.discount).trim() !== ""
  ) {
    const d = toNumber(p.discount);
    if (Number.isFinite(d)) return clamp(Math.round(d), 0, 100);
  }

  if (mrp > 0 && selling <= mrp) {
    return clamp(Math.round(((mrp - selling) / mrp) * 100), 0, 100);
  }

  return 0;
};

const digitsOnly = (v: string) => v.replace(/\D/g, "");

const normalizeVariantValue = (value: unknown) =>
  String(value ?? "").trim();

const buildVariantProductName = ({
  productName,
  variantLabel,
  selectedSize,
  selectedColor,
}: {
  productName: string;
  variantLabel?: string;
  selectedSize?: string;
  selectedColor?: string;
}) => {
  const explicitLabel = normalizeVariantValue(variantLabel);
  if (explicitLabel) {
    return explicitLabel;
  }

  const parts: string[] = [];
  const size = normalizeVariantValue(selectedSize);
  const color = normalizeVariantValue(selectedColor);

  if (size) {
    parts.push(`Size: ${size}`);
  }

  if (color) {
    parts.push(`Color: ${color}`);
  }

  return parts.length > 0
    ? `${productName} (${parts.join(", ")})`
    : productName;
};

const isValidPhone = (v: string) => {
  const d = digitsOnly(v);
  return d.length >= 10 && d.length <= 13;
};

const hasStockField = (p?: ProductUI | null) => {
  if (!p) return false;
  return (
    p.stock !== undefined &&
    p.stock !== null &&
    String(p.stock).trim() !== ""
  );
};

const getPrimarySignupNumber = (user?: UserProfile | null) => {
  return String(user?.contact || user?.mobile || user?.phone || "").trim();
};

const getAlternateSignupNumber = (user?: UserProfile | null) => {
  return String(user?.alternateContactNumber || "").trim();
};

const getDefaultAddressText = (user?: UserProfile | null) => {
  if (!user?.address) return "";
  if (typeof user.address === "string") return user.address.trim();

  const a = user.address as AddressUI;
  return (
    a.address ||
    [
      a.line1 || a.addressLine1,
      a.line2 || a.addressLine2 || a.area,
      a.landmark,
      a.city,
      a.state,
      a.pincode ?? a.zip,
      a.country,
    ]
      .filter(Boolean)
      .join(", ")
  ).trim();
};

const buildSavedAddresses = (user?: UserProfile | null): SavedAddressUI[] => {
  if (!user) return [];

  const primaryContact = getPrimarySignupNumber(user);
  const altContact = getAlternateSignupNumber(user);
  const seen = new Set<string>();

  const items: SavedAddressUI[] = [];

  const defaultAddress = getDefaultAddressText(user);
  if (defaultAddress) {
    seen.add(
      `${defaultAddress.trim().toLowerCase()}::${digitsOnly(primaryContact)}`
    );

    items.push({
      _id: "default-address",
      label: "Default Address",
      address: defaultAddress,
      contactNumber: primaryContact,
      alternateContactNumber: altContact,
      isDefault: true,
      isRemovable: false,
    });
  }

  if (Array.isArray(user.addresses) && user.addresses.length > 0) {
    user.addresses.forEach((addr, index) => {
      const addressText =
        addr.address ||
        [
          addr.line1 || addr.addressLine1,
          addr.line2 || addr.addressLine2 || addr.area,
          addr.landmark,
          addr.city,
          addr.state,
          addr.pincode ?? addr.zip,
          addr.country,
        ]
          .filter(Boolean)
          .join(", ");

      if (!addressText.trim()) return;

      const dedupeKey = `${addressText.trim().toLowerCase()}::${digitsOnly(
        String(addr.contactNumber || "").trim() || primaryContact
      )}`;

      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      items.push({
        _id: String(addr._id || addr.id || `saved-${index}`),
        label: addr.label || `Saved Address ${index + 1}`,
        address: addressText.trim(),
        contactNumber:
          String(addr.contactNumber || "").trim() || primaryContact,
        alternateContactNumber:
          String(addr.alternateContactNumber || "").trim() || altContact,
        isDefault: false,
        isRemovable: true,
      });
    });
  }

  return items;
};

const extractUser = (data: any): UserProfile | null =>
  (data?.user || data?.data?.user || data?.data || data || null) as UserProfile;

const extractOrderId = (data: any) =>
  data?.orderId ||
  data?.order?._id ||
  data?.order?.id ||
  data?.data?.orderId ||
  data?.data?.order?._id ||
  data?.data?.order?.id ||
  null;

const extractCheckoutUrl = (data: any) =>
  data?.checkoutUrl ||
  data?.data?.checkoutUrl ||
  data?.payment?.checkoutUrl ||
  data?.data?.payment?.checkoutUrl ||
  null;

const extractPaymentPayload = (data: any) =>
  data?.payment || data?.data?.payment || null;

export const useBuyNowCheckout = (productId?: string) => {
  const navigate = useNavigate();
  const location = useLocation();

  const token = useAppSelector((s) => s.auth?.token);
  const authUser = useAppSelector(
    (s) => (s.auth?.user as UserProfile | null) ?? null
  );

  const { data: allProducts = [], isLoading: productsLoading, isError } =
    useGetProductsQuery() as {
      data?: ProductUI[];
      isLoading: boolean;
      isError: boolean;
    };
  const { data: storefrontSettingsData } = useGetStorefrontSettingsQuery();
  const storefrontSettings = normalizeStorefrontSettings(storefrontSettingsData);

  const product = useMemo(
    () => allProducts.find((p) => p._id === productId) ?? null,
    [allProducts, productId]
  );

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [selectedAddressIndex, setSelectedAddressIndex] = useState(0);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [removingAddressId, setRemovingAddressId] = useState<string | null>(
    null
  );

  const [newAddress, setNewAddress] = useState<NewAddressForm>({
    address: "",
    contactNumber: "",
    alternateContactNumber: "",
  });

  const fallbackBackRoute =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    typeof (location.state as { from?: unknown }).from === "string"
      ? (location.state as { from: string }).from
      : "/shop";

  const selectedVariant = useMemo(() => {
    const state =
      typeof location.state === "object" && location.state !== null
        ? (location.state as {
            selectedColor?: unknown;
            selectedSize?: unknown;
            variantLabel?: unknown;
          })
        : null;

    return {
      selectedColor: normalizeVariantValue(state?.selectedColor),
      selectedSize: normalizeVariantValue(state?.selectedSize),
      variantLabel: normalizeVariantValue(state?.variantLabel),
    };
  }, [location.state]);

  const productDisplayName = useMemo(
    () =>
      buildVariantProductName({
        productName: product?.name || "Product",
        variantLabel: selectedVariant.variantLabel,
        selectedSize: selectedVariant.selectedSize,
        selectedColor: selectedVariant.selectedColor,
      }),
    [
      product?.name,
      selectedVariant.selectedColor,
      selectedVariant.selectedSize,
      selectedVariant.variantLabel,
    ]
  );

  const activeUser = profile ?? authUser;

  const savedAddresses = useMemo(
    () => buildSavedAddresses(activeUser),
    [activeUser]
  );

  const productImage = useMemo(() => getProductImage(product), [product]);

  const pricing = useMemo(() => {
    const { mrp, selling } = getMrpAndSelling(product);
    const discountPct = product ? getDiscountPct(product, mrp, selling) : 0;
    const shippingFee = getDeliveryCharge(selling, storefrontSettings);
    const platformFee = 0;
    const totalAmount = selling + shippingFee + platformFee;

    return {
      mrp,
      selling,
      discountPct,
      shippingFee,
      platformFee,
      totalAmount,
    };
  }, [product, storefrontSettings]);

  const hasStockInfo = hasStockField(product);
  const stock = hasStockInfo ? toNumber(product?.stock) : null;
  const isOutOfStock = hasStockInfo && (stock ?? 0) <= 0;

  const selectedSavedAddress =
    !useNewAddress && savedAddresses.length > 0
      ? savedAddresses[selectedAddressIndex]
      : null;

  const syncDraftAddress = useCallback((user?: UserProfile | null) => {
    const signupPhone = getPrimarySignupNumber(user);
    const altPhone = getAlternateSignupNumber(user);
    const signupAddress = getDefaultAddressText(user);

    setNewAddress((prev) => ({
      address: prev.address || signupAddress,
      contactNumber: prev.contactNumber || signupPhone,
      alternateContactNumber: prev.alternateContactNumber || altPhone,
    }));
  }, []);

  useEffect(() => {
    if (!token) {
      navigate("/login", {
        replace: true,
        state: { from: productId ? `/checkout/buy-now/${productId}` : "/shop" },
      });
      return;
    }

    let cancelled = false;

    const fetchProfile = async () => {
      setProfileLoading(true);
      setProfileError("");

      try {
        const res = await fetch(`${API_URL}/api/users/me`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(data?.message || "Failed to load your profile.");
        }

        const user = extractUser(data);

        if (!cancelled) {
          setProfile(user);
          syncDraftAddress(user || authUser);

          setUseNewAddress(buildSavedAddresses(user).length === 0);
          setSelectedAddressIndex(0);
        }
      } catch (err) {
        if (!cancelled) {
          setProfile(authUser ?? null);
          setProfileError(
            err instanceof Error ? err.message : "Failed to load profile."
          );
          syncDraftAddress(authUser);

          setUseNewAddress(buildSavedAddresses(authUser).length === 0);
          setSelectedAddressIndex(0);
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    };

    void fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [token, navigate, productId, authUser, syncDraftAddress]);

  useEffect(() => {
    if (savedAddresses.length === 0) {
      setSelectedAddressIndex(0);
      setUseNewAddress(true);
      return;
    }

    if (selectedAddressIndex > savedAddresses.length - 1) {
      setSelectedAddressIndex(0);
    }
  }, [savedAddresses, selectedAddressIndex]);

  const finalAddressPreview = useMemo(() => {
    return useNewAddress
      ? newAddress.address
      : selectedSavedAddress?.address || "";
  }, [useNewAddress, newAddress.address, selectedSavedAddress]);

  const finalPhonePreview = useMemo(() => {
    return useNewAddress
      ? newAddress.contactNumber
      : selectedSavedAddress?.contactNumber || "";
  }, [useNewAddress, newAddress.contactNumber, selectedSavedAddress]);

  const finalAlternatePhonePreview = useMemo(() => {
    return useNewAddress
      ? newAddress.alternateContactNumber
      : selectedSavedAddress?.alternateContactNumber || "";
  }, [useNewAddress, newAddress.alternateContactNumber, selectedSavedAddress]);

  const setNewAddressField = useCallback(
    <K extends keyof NewAddressForm>(field: K, value: NewAddressForm[K]) => {
      setNewAddress((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const toggleAddressMode = useCallback(() => {
    setOrderError("");

    if (savedAddresses.length === 0) {
      setUseNewAddress(true);
      return;
    }

    setUseNewAddress((prev) => !prev);
  }, [savedAddresses.length]);

  const openNewAddressForm = useCallback(() => {
    setOrderError("");
    setNewAddress({
      address: "",
      contactNumber: getPrimarySignupNumber(activeUser),
      alternateContactNumber: getAlternateSignupNumber(activeUser),
    });
    setUseNewAddress(true);
  }, [activeUser]);

  const showSavedAddresses = useCallback(() => {
    if (savedAddresses.length === 0) return;
    setOrderError("");
    setUseNewAddress(false);
    setSelectedAddressIndex(0);
  }, [savedAddresses.length]);

  const saveAddressToAccount = useCallback(
    async (payload: {
      address: string;
      contactNumber: string;
      alternateContactNumber?: string;
    }) => {
      if (!token) return null;

      const res = await fetch(`${API_URL}/api/users/addresses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Failed to save address.");
      }

      const updatedUser = extractUser(data);
      if (updatedUser) {
        setProfile(updatedUser);
      }

      return updatedUser;
    },
    [token]
  );

  const saveAddressDraft = useCallback(async () => {
    const finalAddress = newAddress.address.trim();
    const finalContact = newAddress.contactNumber.trim();
    const finalAlternate = newAddress.alternateContactNumber.trim();

    if (!finalAddress) {
      setOrderError("Please enter address.");
      return false;
    }

    if (!finalContact || !isValidPhone(finalContact)) {
      setOrderError("Please enter a valid contact number.");
      return false;
    }

    if (finalAlternate && !isValidPhone(finalAlternate)) {
      setOrderError("Please enter a valid alternate contact number.");
      return false;
    }

    try {
      setSavingAddress(true);
      setOrderError("");

      const updatedUser = await saveAddressToAccount({
        address: finalAddress,
        contactNumber: finalContact,
        alternateContactNumber: finalAlternate,
      });

      const nextAddresses = buildSavedAddresses(updatedUser || activeUser);
      const savedIndex = nextAddresses.findIndex(
        (item) =>
          !item.isDefault &&
          item.address.trim().toLowerCase() === finalAddress.toLowerCase() &&
          digitsOnly(item.contactNumber) === digitsOnly(finalContact)
      );

      setSelectedAddressIndex(savedIndex >= 0 ? savedIndex : 0);
      setUseNewAddress(false);
      return true;
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : "Failed to save address."
      );
      return false;
    } finally {
      setSavingAddress(false);
    }
  }, [activeUser, newAddress, saveAddressToAccount]);

  const removeSavedAddress = useCallback(
    async (addressId: string, isDefault: boolean) => {
      if (!token || !addressId || isDefault) return;

      try {
        setRemovingAddressId(addressId);
        setOrderError("");

        const res = await fetch(`${API_URL}/api/users/addresses/${addressId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(data?.message || "Failed to remove address.");
        }

        const updatedUser = extractUser(data);
        if (updatedUser) {
          setProfile(updatedUser);
        }

        setSelectedAddressIndex(0);
      } catch (err) {
        setOrderError(
          err instanceof Error ? err.message : "Failed to remove address."
        );
      } finally {
        setRemovingAddressId(null);
      }
    },
    [token]
  );

  const verifyOnlinePayment = useCallback(
    async (payload: {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      if (!token) {
        throw new Error("You are not logged in.");
      }

      const res = await fetch(`${API_URL}/api/payments/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Payment verification failed.");
      }

      return data;
    },
    [token]
  );

  const openRazorpayPayment = useCallback(
    async (responseData: any, finalContact: string) => {
      const loaded = await loadScript(
        "https://checkout.razorpay.com/v1/checkout.js"
      );

      if (!loaded || !window.Razorpay) {
        throw new Error("Failed to load Razorpay SDK.");
      }

      const orderId = extractOrderId(responseData);
      const payment = extractPaymentPayload(responseData) || {};

      const provider = String(
        payment?.provider || payment?.gateway || ""
      ).toUpperCase();

      const razorpayKey =
        payment?.razorpayKey ||
        payment?.key ||
        import.meta.env.VITE_RAZORPAY_KEY_ID;

      const razorpayOrderId =
        payment?.razorpayOrderId ||
        payment?.gatewayOrderId ||
        payment?.orderId;

      const amount = toNumber(payment?.amount) || Math.round(pricing.totalAmount * 100);
      const currency = String(payment?.currency || "INR").toUpperCase();

      if (provider !== "RAZORPAY" && !razorpayOrderId) {
        throw new Error("Unsupported online payment response.");
      }

      if (!razorpayKey || !razorpayOrderId || !orderId) {
        throw new Error("Invalid Razorpay payment data.");
      }

      const rzp = new window.Razorpay({
        key: razorpayKey,
        amount,
        currency,
        name: "My Store",
        description: productDisplayName || "Order Payment",
        order_id: razorpayOrderId,
        prefill: {
          name: `${String(activeUser?.firstName || "").trim()} ${String(
            activeUser?.lastName || ""
          ).trim()}`.trim(),
          email: String(activeUser?.email || "").trim(),
          contact: finalContact || getPrimarySignupNumber(activeUser),
        },
        theme: {
          color: "#7c3aed",
        },
        modal: {
          ondismiss: () => {
            setOrderError("Payment cancelled.");
          },
        },
        handler: async (paymentResult: any) => {
          try {
            const verifyData = await verifyOnlinePayment({
              orderId: String(orderId),
              razorpay_order_id: String(
                paymentResult?.razorpay_order_id || razorpayOrderId
              ),
              razorpay_payment_id: String(
                paymentResult?.razorpay_payment_id || ""
              ),
              razorpay_signature: String(
                paymentResult?.razorpay_signature || ""
              ),
            });

            const verifiedOrderId =
              extractOrderId(verifyData) || String(orderId);

            navigate(`/orders/${verifiedOrderId}/tracker`);
          } catch (err) {
            setOrderError(
              err instanceof Error
                ? err.message
                : "Payment verification failed."
            );
          }
        },
      });

      if (typeof rzp.on === "function") {
        rzp.on("payment.failed", (resp: any) => {
          const msg =
            resp?.error?.description ||
            resp?.error?.reason ||
            "Online payment failed.";
          setOrderError(msg);
        });
      }

      rzp.open();
    },
    [
      activeUser,
      navigate,
      pricing.totalAmount,
      productDisplayName,
      verifyOnlinePayment,
    ]
  );

  const placeOrder = useCallback(async () => {
    if (!token || !product) return;

    setOrderError("");

    if (isOutOfStock) {
      setOrderError("This product is out of stock.");
      return;
    }

    const finalAddress = useNewAddress
      ? newAddress.address.trim()
      : selectedSavedAddress?.address?.trim() || "";

    const finalContact = useNewAddress
      ? newAddress.contactNumber.trim()
      : selectedSavedAddress?.contactNumber?.trim() || "";

    const finalAlternateContact = useNewAddress
      ? newAddress.alternateContactNumber.trim()
      : selectedSavedAddress?.alternateContactNumber?.trim() || "";

    if (!finalAddress) {
      setOrderError("Please enter/select address.");
      return;
    }

    if (!finalContact || !isValidPhone(finalContact)) {
      setOrderError("Please enter a valid contact number.");
      return;
    }

    if (finalAlternateContact && !isValidPhone(finalAlternateContact)) {
      setOrderError("Please enter a valid alternate contact number.");
      return;
    }

    try {
      setPlacingOrder(true);

      if (useNewAddress && saveNewAddress) {
        const alreadyExists = savedAddresses.some(
          (addr) =>
            addr.address.trim().toLowerCase() === finalAddress.toLowerCase() &&
            digitsOnly(addr.contactNumber) === digitsOnly(finalContact)
        );

        if (!alreadyExists) {
          await saveAddressToAccount({
            address: finalAddress,
            contactNumber: finalContact,
            alternateContactNumber: finalAlternateContact,
          });
        }
      }

      const payload = {
        productId: product._id,
        name: productDisplayName,
        qty: 1,
        paymentMethod,
        shippingAddress: {
          address: finalAddress,
          contactNumber: finalContact,
          alternateContactNumber: finalAlternateContact,
        },
        addressId:
          !useNewAddress &&
          selectedSavedAddress &&
          selectedSavedAddress._id !== "default-address"
            ? selectedSavedAddress._id
            : undefined,
        saveAddress: useNewAddress && saveNewAddress,
      };

      const res = await fetch(`${API_URL}/api/orders/buy-now`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || "Failed to place order.");
      }

      const orderId = extractOrderId(data);
      const checkoutUrl = extractCheckoutUrl(data);
      const payment = extractPaymentPayload(data);
      const paymentProvider = String(
        payment?.provider || payment?.gateway || ""
      ).toUpperCase();

      if (paymentMethod === "ONLINE") {
        if (checkoutUrl) {
          window.location.href = checkoutUrl;
          return;
        }

        if (paymentProvider === "RAZORPAY" || payment?.razorpayOrderId) {
          setPlacingOrder(false);
          await openRazorpayPayment(data, finalContact);
          return;
        }

        if (orderId) {
          navigate("/");
          return;
        }

        throw new Error("Online payment session could not be started.");
      }

      if (orderId) {
        navigate("/");
        return;
      }

      navigate("/");
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setPlacingOrder(false);
    }
  }, [
    token,
    product,
    productDisplayName,
    isOutOfStock,
    useNewAddress,
    newAddress,
    selectedSavedAddress,
    paymentMethod,
    saveNewAddress,
    savedAddresses,
    saveAddressToAccount,
    navigate,
    openRazorpayPayment,
  ]);

  return {
    token,
    product,
    productDisplayName,
    productImage,
    selectedColor: selectedVariant.selectedColor,
    selectedSize: selectedVariant.selectedSize,
    isPageLoading: productsLoading || profileLoading,
    hasPageError: !productsLoading && (isError || !product),
    profileError,
    paymentMethod,
    setPaymentMethod,
    useNewAddress,
    toggleAddressMode,
    openNewAddressForm,
    showSavedAddresses,
    savedAddresses,
    selectedAddressIndex,
    setSelectedAddressIndex,
    newAddress,
    setNewAddressField,
    saveNewAddress,
    setSaveNewAddress,
    savingAddress,
    saveAddressDraft,
    removingAddressId,
    removeSavedAddress,
    placingOrder,
    orderError,
    pricing,
    hasStockInfo,
    isOutOfStock,
    finalPhonePreview,
    finalAlternatePhonePreview,
    finalAddressPreview,
    placeOrder,
    goBack: () => navigate(fallbackBackRoute),
  };
};
