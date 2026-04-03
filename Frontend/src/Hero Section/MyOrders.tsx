import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAppSelector } from "../Hooks/Hook";
import {
  useCancelOrderMutation,
  useGetUserOrdersQuery,
} from "../Hooks/OrderLogic";
import {
  canCancelOrder,
  getUserCurrentStatusLabel,
} from "../utils/userOrderStatus";
import { useOrderItemImages } from "../Hooks/useOrderItemImages";

const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Pending";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Pending";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const addDays = (value: Date, days: number) => {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
};

const getReturnDeadline = (order: any) => {
  const directWindow = order?.returnWindowEndsAt
    ? new Date(order.returnWindowEndsAt)
    : null;

  if (directWindow && !Number.isNaN(directWindow.getTime())) {
    return directWindow;
  }

  const deliveredStep = (
    Array.isArray(order?.trackingTimeline) ? order.trackingTimeline : []
  ).find((step: any) => step?.key === "delivered" && step?.completedAt);

  const deliveredAt = deliveredStep?.completedAt
    ? new Date(deliveredStep.completedAt)
    : order?.updatedAt
    ? new Date(order.updatedAt)
    : order?.createdAt
    ? new Date(order.createdAt)
    : null;

  if (!deliveredAt || Number.isNaN(deliveredAt.getTime())) {
    return null;
  }

  return addDays(deliveredAt, 7);
};

const canRequestReturnForOrder = (order: any) => {
  if (!order) return false;
  if (order.returnEligible) return true;
  if (order.trackingStatus !== "delivered") return false;
  if (order.returnStatus && order.returnStatus !== "not_requested") return false;

  const deadline = getReturnDeadline(order);
  return Boolean(deadline && deadline.getTime() >= Date.now());
};

const getStatusStyles = (status: string) => {
  const styles: Record<string, { bg: string; text: string; dot: string }> = {
    placed: {
      bg: "bg-blue-50",
      text: "text-blue-700",
      dot: "bg-blue-500",
    },
    confirmed: {
      bg: "bg-indigo-50",
      text: "text-indigo-700",
      dot: "bg-indigo-500",
    },
    processing: {
      bg: "bg-yellow-50",
      text: "text-yellow-700",
      dot: "bg-yellow-500",
    },
    shipped: {
      bg: "bg-purple-50",
      text: "text-purple-700",
      dot: "bg-purple-500",
    },
    out_for_delivery: {
      bg: "bg-orange-50",
      text: "text-orange-700",
      dot: "bg-orange-500",
    },
    delivered: {
      bg: "bg-green-50",
      text: "text-green-700",
      dot: "bg-green-500",
    },
    cancelled: {
      bg: "bg-red-50",
      text: "text-red-700",
      dot: "bg-red-500",
    },
  };

  return (
    styles[status] || {
      bg: "bg-gray-50",
      text: "text-gray-700",
      dot: "bg-gray-500",
    }
  );
};

const getShipToText = (
  shippingAddress?:
    | {
        address?: string;
        contactNumber?: string;
        alternateContactNumber?: string;
      }
    | null
) => {
  if (!shippingAddress) return "Customer";

  if (
    "name" in shippingAddress &&
    typeof shippingAddress.name === "string" &&
    shippingAddress.name.trim()
  ) {
    return shippingAddress.name;
  }

  if (shippingAddress.address?.trim()) {
    return shippingAddress.address;
  }

  return "Customer";
};

const MyOrders = () => {
  const navigate = useNavigate();
  const auth = useAppSelector((state) => state.auth);

  const userId = auth.user?.id ?? "";
  const isLoggedIn = Boolean(auth.user && auth.token);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  const { data, isLoading, isError, refetch } = useGetUserOrdersQuery(
    { userId },
    { skip: !userId || !isLoggedIn }
  );
  const [cancelOrder, { isLoading: isCancellingOrder }] =
    useCancelOrderMutation();
  const [cancellingOrderId, setCancellingOrderId] = useState("");

  if (!isLoggedIn) {
    return null;
  }

  const orders = data?.orders ?? [];
  const orderItems = orders.flatMap((order) =>
    Array.isArray(order.items) ? order.items : []
  );
  const { getImageForItem } = useOrderItemImages(orderItems);

  const getDisplayOrderCode = (order: (typeof orders)[number]) =>
    order.orderCode || order._id;

  const handleCancelOrder = async (orderId: string) => {
    const shouldCancel = window.confirm(
      "Do you want to cancel this order? The reserved stock will be added back automatically."
    );

    if (!shouldCancel) {
      return;
    }

    try {
      setCancellingOrderId(orderId);
      await cancelOrder({ orderId }).unwrap();
      await refetch();
    } catch (error) {
      const value = error as {
        data?: { message?: string };
        message?: string;
      };

      window.alert(
        value?.data?.message ||
          value?.message ||
          "Unable to cancel this order right now."
      );
    } finally {
      setCancellingOrderId("");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
              <p className="mt-4 text-sm text-gray-600">
                Loading your orders...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-6 w-6 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-gray-900">
              Failed to load orders
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              We couldn't fetch your orders right now. Please try again.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                Try Again
              </button>
              <Link
                to="/shop"
                className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Your Orders</h1>
              <p className="mt-1 text-sm text-gray-500">
                {orders.length} {orders.length === 1 ? "order" : "orders"}{" "}
                placed
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center justify-center rounded-lg bg-yellow-400 px-5 py-2.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-yellow-500"
            >
              <svg
                className="mr-2 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
              </svg>
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {orders.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
              <svg
                className="h-10 w-10 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
            </div>
            <h2 className="mt-6 text-xl font-semibold text-gray-900">
              No orders yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Looks like you haven't placed any orders yet. Start shopping to
              see your orders here!
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const trackingTimeline =
                Array.isArray(order.trackingTimeline) &&
                order.trackingTimeline.length > 0
                  ? order.trackingTimeline
                  : [
                      {
                        key: "placed" as const,
                        label: "Order placed",
                        description: "We created your order successfully.",
                        status: "current" as const,
                        completedAt: order.createdAt ?? null,
                      },
                    ];

              const items = Array.isArray(order.items) ? order.items : [];

              const currentStep = getUserCurrentStatusLabel({
                trackingStatus: order.trackingStatus,
                trackingTimeline,
              });

              const statusStyles = getStatusStyles(order.trackingStatus || "");
              const orderTrackerPath = `/orders/${order._id}/tracker`;

              return (
                <div
                  key={order._id}
                  className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
                >
                  <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                        <div>
                          <span className="text-gray-500">Order Placed</span>
                          <p className="font-medium text-gray-900">
                            {formatDate(order.createdAt)}
                          </p>
                        </div>

                        <div className="hidden sm:block">
                          <span className="text-gray-500">Total</span>
                          <p className="font-semibold text-gray-900">
                            {formatINR(order.total || 0)}
                          </p>
                        </div>

                        <div className="hidden md:block">
                          <span className="text-gray-500">Ship To</span>
                          <p className="font-medium text-gray-900">
                            {getShipToText(order.shippingAddress)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-gray-500">ORDER #</span>
                        <p className="font-mono text-sm text-blue-600">
                          {getDisplayOrderCode(order)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${statusStyles.bg}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${statusStyles.dot}`}
                        ></span>
                        <span
                          className={`text-sm font-semibold ${statusStyles.text}`}
                        >
                          {currentStep}
                        </span>
                      </div>

                      {order.returnStatus &&
                        order.returnStatus !== "not_requested" && (
                          <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                            Return {order.returnStatus}
                          </span>
                        )}
                    </div>

                    <div className="divide-y divide-gray-100">
                      {items.length > 0 ? (
                        items.map((item, itemIndex) => (
                          <div
                            key={`${order._id}-${item.productId || itemIndex}`}
                            className="flex gap-4 py-4 first:pt-0 last:pb-0"
                          >
                            <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                              <img
                                src={getImageForItem(item)}
                                alt={item.name || "Order item"}
                                className="h-full w-full object-cover object-center"
                                onError={(event) => {
                                  event.currentTarget.src =
                                    "https://via.placeholder.com/120?text=Item";
                                }}
                              />
                            </div>

                            <div className="flex flex-1 flex-col justify-between">
                              <div>
                                <h3 className="line-clamp-2 text-sm font-medium text-gray-900 hover:text-blue-600">
                                  {item.name || "Order item"}
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                  Qty: {item.qty || 0}
                                </p>
                              </div>
                              <p className="text-sm font-semibold text-gray-900">
                                {formatINR(item.lineTotal || 0)}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-4 text-center text-sm text-gray-500">
                          Order items are not available for this record yet.
                        </div>
                      )}
                    </div>

                    <div className="mt-4 rounded-lg bg-gray-50 p-4 sm:hidden">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Subtotal</span>
                        <span className="text-gray-900">
                          {formatINR(order.subtotal || 0)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="text-gray-500">Shipping</span>
                        <span className="text-gray-900">
                          {formatINR(order.shipping || 0)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-2">
                        <span className="font-semibold text-gray-900">Total</span>
                        <span className="font-bold text-gray-900">
                          {formatINR(order.total || 0)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                      <Link
                        to={orderTrackerPath}
                        className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                      >
                        <svg
                          className="mr-2 h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                          />
                        </svg>
                        Track Order
                      </Link>

                      {canRequestReturnForOrder(order) && (
                        <Link
                          to={`/orders/${order._id}/return`}
                          className="inline-flex items-center rounded-lg border border-orange-300 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-700 transition-colors hover:bg-orange-100"
                        >
                          <svg
                            className="mr-2 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z"
                            />
                          </svg>
                          Request Return
                        </Link>
                      )}

                      {canCancelOrder(order.trackingStatus) && (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(order._id)}
                          disabled={
                            isCancellingOrder &&
                            cancellingOrderId === order._id
                          }
                          className="inline-flex items-center rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isCancellingOrder && cancellingOrderId === order._id
                            ? "Cancelling..."
                            : "Cancel Order"}
                        </button>
                      )}

                      <Link
                        to={orderTrackerPath}
                        className="ml-auto text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        View Order Details →
                      </Link>
                    </div>
                  </div>

                  <div className="hidden border-t border-gray-200 bg-gray-50 px-6 py-3 sm:block">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">Subtotal:</span>
                          <span className="font-medium text-gray-900">
                            {formatINR(order.subtotal || 0)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">Shipping:</span>
                          <span className="font-medium text-gray-900">
                            {formatINR(order.shipping || 0)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-700">Order Total:</span>
                        <span className="text-lg font-bold text-gray-900">
                          {formatINR(order.total || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {orders.length > 0 && (
          <div className="mt-8 flex items-center justify-center">
            <p className="text-sm text-gray-500">
              Showing {orders.length} of {orders.length} orders
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrders;
