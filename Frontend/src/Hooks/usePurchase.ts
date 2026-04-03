import { useNavigate } from "react-router-dom";
import { clearCart } from "./CartPage";
import { useAppDispatch, useAppSelector } from "./Hook";
import { useCreateOrderMutation } from "./OrderLogic";

type SinglePurchaseInput = {
  productId: string;
  name?: string;
  qty?: number;
  image?: string;
  shipping?: number;
  onSuccess?: () => void;
};

type CartPurchaseInput = {
  _id: string;
  productId?: string;
  name: string;
  qty: number;
  image?: string;
};

type CheckoutProfile = {
  address?: string;
  contact?: string;
  alternateContactNumber?: string;
  addresses?: {
    address?: string;
    contactNumber?: string;
    alternateContactNumber?: string;
  }[];
};

const getErrorMessage = (error: unknown) => {
  const value = error as {
    data?: { message?: string; error?: string };
    error?: string;
    message?: string;
  };

  return (
    value?.data?.message ||
    value?.data?.error ||
    value?.error ||
    value?.message ||
    "Something went wrong while placing the order."
  );
};

const extractBaseProductId = (value: string) => {
  const text = String(value || "").trim();
  const objectIdMatch = text.match(/[a-f0-9]{24}/i);

  if (objectIdMatch) {
    return objectIdMatch[0];
  }

  return text.split("_")[0] || text;
};

export const usePurchase = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);
  const [createOrder, { isLoading }] = useCreateOrderMutation();

  const userId = auth.user?.id;
  const token = auth.token;
  const isLoggedIn = Boolean(auth.user && auth.token);

  const ensureLoggedIn = () => {
    if (isLoggedIn && userId) {
      return userId;
    }

    navigate("/login");
    return null;
  };

  const getDefaultShippingAddress = async () => {
    const fallbackProfile = auth.user as CheckoutProfile | null;
    let profile = fallbackProfile;

    if (token) {
      try {
        const res = await fetch("http://localhost:5000/api/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json().catch(() => null);
        if (res.ok) {
          profile = (data?.user || data?.data?.user || data?.data || data) as
            | CheckoutProfile
            | null;
        }
      } catch {
        // Keep fallback profile from auth state.
      }
    }

    const signupAddress = String(profile?.address || "").trim();
    const signupContact = String(profile?.contact || "").trim();
    const signupAlternate = String(profile?.alternateContactNumber || "").trim();

    if (signupAddress && signupContact) {
      return {
        address: signupAddress,
        contactNumber: signupContact,
        alternateContactNumber: signupAlternate,
      };
    }

    const savedAddress = Array.isArray(profile?.addresses)
      ? profile.addresses.find(
          (item) =>
            String(item?.address || "").trim() &&
            String(item?.contactNumber || "").trim()
        )
      : null;

    if (savedAddress) {
      return {
        address: String(savedAddress.address || "").trim(),
        contactNumber: String(savedAddress.contactNumber || "").trim(),
        alternateContactNumber: String(
          savedAddress.alternateContactNumber || ""
        ).trim(),
      };
    }

    throw new Error(
      "Please add your signup address and contact details before placing the order."
    );
  };

  const buySingleProduct = async (input: SinglePurchaseInput) => {
    const activeUserId = ensureLoggedIn();
    if (!activeUserId) return false;

    try {
      const shippingAddress = await getDefaultShippingAddress();

      const response = await createOrder({
        userId: activeUserId,
        orderType: "buy_now",
        shipping: input.shipping,
        shippingAddress,
        items: [
          {
            productId: extractBaseProductId(input.productId),
            name: input.name,
            qty: input.qty ?? 1,
            image: input.image,
          },
        ],
      }).unwrap();

      input.onSuccess?.();
      navigate(`/orders/${response.order._id}/tracker`, {
        state: {
          successMessage: response.message || "Order placed successfully.",
        },
      });
      return true;
    } catch (error) {
      window.alert(getErrorMessage(error));
      return false;
    }
  };

  const buyCart = async (items: CartPurchaseInput[], shipping: number) => {
    const activeUserId = ensureLoggedIn();
    if (!activeUserId) return false;

    if (!items.length) {
      window.alert("Your cart is empty.");
      return false;
    }

    try {
      const shippingAddress = await getDefaultShippingAddress();

      const response = await createOrder({
        userId: activeUserId,
        orderType: "cart_checkout",
        shipping,
        shippingAddress,
        items: items.map((item) => ({
          productId: extractBaseProductId(item.productId || item._id),
          name: item.name,
          qty: item.qty,
          image: item.image,
        })),
      }).unwrap();

      dispatch(clearCart());
      navigate(`/orders/${response.order._id}/tracker`, {
        state: {
          successMessage: response.message || "Order placed successfully.",
        },
      });
      return true;
    } catch (error) {
      window.alert(getErrorMessage(error));
      return false;
    }
  };

  return {
    isLoggedIn,
    isBuying: isLoading,
    buySingleProduct,
    buyCart,
  };
};
