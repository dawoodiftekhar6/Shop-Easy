import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  useCancelOrderMutation,
  useGetOrderByIdQuery,
} from "../Hooks/OrderLogic";
import { useAppSelector } from "../Hooks/Hook";
import {
  canCancelOrder,
  getUserCurrentStatusLabel,
  getUserTrackingTimeline,
  isOrderCompleted,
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
  if (!isOrderCompleted(order.trackingStatus)) return false;
  if (order.returnStatus && order.returnStatus !== "not_requested") return false;

  const deadline = getReturnDeadline(order);
  return Boolean(deadline && deadline.getTime() >= Date.now());
};

const getShippingAddressText = (
  shippingAddress?:
    | {
        address?: string;
        contactNumber?: string;
        alternateContactNumber?: string;
      }
    | null
) => {
  return shippingAddress?.address?.trim() || "Address not available";
};

const getShippingPhoneText = (
  shippingAddress?:
    | {
        address?: string;
        contactNumber?: string;
        alternateContactNumber?: string;
      }
    | null
) => {
  return (
    shippingAddress?.contactNumber?.trim() ||
    shippingAddress?.alternateContactNumber?.trim() ||
    "Phone not available"
  );
};

const CheckIcon = () => (
  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
    <path
      fillRule="evenodd"
      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

const getStepIcon = (status: string, index: number) => {
  if (status === "completed") {
    return <CheckIcon />;
  }
  return <span className="text-sm font-semibold">{index + 1}</span>;
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return {
        circle: "bg-green-600 text-white border-green-600",
        line: "bg-green-600",
        text: "text-green-700",
      };
    case "current":
      return {
        circle: "bg-blue-600 text-white border-blue-600 ring-4 ring-blue-100",
        line: "bg-gray-300",
        text: "text-blue-700",
      };
    default:
      return {
        circle: "bg-gray-200 text-gray-500 border-gray-300",
        line: "bg-gray-300",
        text: "text-gray-500",
      };
  }
};

type LocationState = {
  successMessage?: string;
};

const OrderTracker = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { successMessage } = (location.state as LocationState) || {};

  const auth = useAppSelector((state) => state.auth);
  const userId = auth.user?.id ?? "";
  const isLoggedIn = Boolean(auth.user && auth.token);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  const { data, isLoading, isError, refetch } = useGetOrderByIdQuery(
    { orderId: orderId ?? "", userId },
    { skip: !orderId || !userId || !isLoggedIn }
  );
  const [cancelOrder, { isLoading: isCancellingOrder }] =
    useCancelOrderMutation();
  const [cancelError, setCancelError] = useState("");

  if (!isLoggedIn) {
    return null;
  }

  const order = data?.order;
  const orderTax = typeof (order as any)?.tax === "number" ? (order as any).tax : 0;

  const trackingTimeline =
    Array.isArray(order?.trackingTimeline) && order.trackingTimeline.length > 0
      ? order.trackingTimeline
      : [
          {
            key: "placed" as const,
            label: "Order placed",
            description: "We created your order successfully.",
            status: "current" as const,
            completedAt: order?.createdAt ?? null,
          },
        ];

  const userTrackingTimeline = getUserTrackingTimeline(trackingTimeline);
  const items = Array.isArray(order?.items) ? order.items : [];
  const { getImageForItem } = useOrderItemImages(items);

  const currentStep = order
    ? getUserCurrentStatusLabel({
        trackingStatus: order.trackingStatus,
        trackingTimeline,
      })
    : "Order placed";

  const displayOrderCode = order?.orderCode || order?._id || "";
  const canRequestReturn = canRequestReturnForOrder(order);
  const hasReturnRequest =
    Boolean(order?.returnStatus) && order?.returnStatus !== "not_requested";
  const returnDeadline = getReturnDeadline(order);
  const canCancelCurrentOrder = canCancelOrder(order?.trackingStatus);

  const handleCancelOrder = async () => {
    if (!order?._id) {
      return;
    }

    const shouldCancel = window.confirm(
      "Do you want to cancel this order? The reserved stock will be added back automatically."
    );

    if (!shouldCancel) {
      return;
    }

    try {
      setCancelError("");
      await cancelOrder({ orderId: order._id }).unwrap();
      await refetch();
    } catch (error) {
      const value = error as {
        data?: { message?: string };
        message?: string;
      };

      setCancelError(
        value?.data?.message ||
          value?.message ||
          "Unable to cancel this order right now."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600" />
              <p className="mt-4 text-sm text-gray-600">Loading order details...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-8 w-8 text-red-600"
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
            <h2 className="mt-4 text-xl font-semibold text-gray-900">Order Not Found</h2>
            <p className="mt-2 text-sm text-gray-500">
              We couldn't find the order you're looking for.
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
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/" className="text-blue-600 hover:text-blue-700 hover:underline">
              Home
            </Link>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <Link to="/orders" className="text-blue-600 hover:text-blue-700 hover:underline">
              Your Orders
            </Link>
            <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="text-gray-500">Order Details</span>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {successMessage && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
            <svg className="h-5 w-5 flex-shrink-0 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-sm font-medium text-green-800">{successMessage}</p>
          </div>
        )}

        <div className="mb-6 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-start gap-x-8 gap-y-2">
                <div>
                  <p className="text-xs text-gray-500">Order Placed</p>
                  <p className="text-sm font-medium text-gray-900">{formatDate(order.createdAt)}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Total</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {formatINR(order.total || 0)}
                  </p>
                </div>

                <div className="max-w-xs">
                  <p className="text-xs text-gray-500">Ship To</p>
                  <p className="break-words text-sm font-medium text-blue-600">
                    {getShippingAddressText(order.shippingAddress)}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {getShippingPhoneText(order.shippingAddress)}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-gray-500">ORDER # {displayOrderCode}</p>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <Link
                    to={`/orders/${order._id}/invoice`}
                    className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Invoice
                  </Link>
                  <span className="text-gray-300">|</span>
                  <Link
                    to={`/orders/${order._id}/tracker`}
                    className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Order Details
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-50 to-blue-50 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-900">{currentStep}</p>
                <p className="text-sm text-gray-600">
                  {order.trackingStatus === "cancelled"
                    ? "This order was cancelled and the reserved stock was restored."
                    : "Your order is being processed"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-6 text-lg font-semibold text-gray-900">Tracking Details</h2>

              <div className="hidden md:block">
                <div className="relative flex justify-between">
                  <div className="absolute left-0 top-5 h-0.5 w-full bg-gray-200">
                    <div
                      className="h-full bg-green-600 transition-all duration-500"
                      style={{
                        width: `${
                          (userTrackingTimeline.filter((s) => s.status === "completed").length /
                            userTrackingTimeline.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  {userTrackingTimeline.map((step, index) => {
                    const colors = getStatusColor(step.status);
                    return (
                      <div
                        key={step.key}
                        className="relative flex flex-col items-center"
                        style={{ width: `${100 / userTrackingTimeline.length}%` }}
                      >
                        <div
                          className={`z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 ${colors.circle} bg-white`}
                        >
                          {getStepIcon(step.status, index)}
                        </div>
                        <div className="mt-3 text-center">
                          <p className={`text-sm font-medium ${colors.text}`}>{step.label}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            {step.status === "upcoming" ? "Pending" : formatDate(step.completedAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 md:hidden">
                {userTrackingTimeline.map((step, index) => {
                  const colors = getStatusColor(step.status);
                  const isLast = index === userTrackingTimeline.length - 1;

                  return (
                    <div key={step.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${colors.circle}`}
                        >
                          {getStepIcon(step.status, index)}
                        </div>
                        {!isLast && (
                          <div
                            className={`mt-1 h-12 w-0.5 ${
                              step.status === "completed" ? "bg-green-600" : "bg-gray-200"
                            }`}
                          />
                        )}
                      </div>

                      <div className="flex-1 pb-4">
                        <p className={`font-medium ${colors.text}`}>{step.label}</p>
                        <p className="text-sm text-gray-500">{step.description}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          {step.status === "upcoming" ? "Pending" : formatDate(step.completedAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
                <h2 className="text-lg font-semibold text-gray-900">Items in this Order</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {items.length > 0 ? (
                  items.map((item, itemIndex) => (
                    <div
                      key={`${order._id}-${item.productId || itemIndex}`}
                      className="flex gap-4 p-4 sm:p-6"
                    >
                      <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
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

                      <div className="flex flex-1 flex-col">
                        <div className="flex justify-between gap-4">
                          <div>
                            <h3 className="text-sm font-medium text-gray-900 hover:text-blue-600">
                              {item.name || "Order item"}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">Quantity: {item.qty || 0}</p>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">
                            {formatINR(item.lineTotal || 0)}
                          </p>
                        </div>

                        <div className="mt-auto flex items-center gap-4 pt-4">
                          <button
                            type="button"
                            className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            Buy it again
                          </button>
                          <span className="text-gray-300">|</span>
                          <button
                            type="button"
                            className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            View product
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-sm text-gray-500">
                    Order items are not available for this record yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {(canCancelCurrentOrder || cancelError) && (
              <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <h3 className="text-base font-semibold text-gray-900">
                  Order Actions
                </h3>

                {canCancelCurrentOrder ? (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600">
                      Need to stop this order? You can cancel it before it ships,
                      and the product stock will be added back automatically.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCancelOrder()}
                      disabled={isCancellingOrder}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isCancellingOrder ? "Cancelling..." : "Cancel Order"}
                    </button>
                  </div>
                ) : null}

                {cancelError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {cancelError}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-base font-semibold text-gray-900">Order Summary</h3>

              <div className="mt-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">{formatINR(order.subtotal || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-gray-900">{formatINR(order.shipping || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax</span>
                  <span className="text-gray-900">{formatINR(orderTax)}</span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span className="text-base font-semibold text-gray-900">Order Total</span>
                    <span className="text-lg font-bold text-gray-900">
                      {formatINR(order.total || 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-base font-semibold text-gray-900">Shipping Address</h3>
              <div className="mt-3 text-sm text-gray-600">
                <p className="break-words text-gray-900">
                  {getShippingAddressText(order.shippingAddress)}
                </p>
                <p className="mt-2">
                  <span className="font-medium text-gray-900">Phone: </span>
                  {getShippingPhoneText(order.shippingAddress)}
                </p>
                {order.shippingAddress?.alternateContactNumber && (
                  <p className="mt-1">
                    <span className="font-medium text-gray-900">Alternate: </span>
                    {order.shippingAddress.alternateContactNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-base font-semibold text-gray-900">Returns & Refunds</h3>

              <div className="mt-4">
                {hasReturnRequest ? (
                  <div className="rounded-lg bg-amber-50 p-4">
                    <div className="flex items-center gap-2">
                      <svg className="h-5 w-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="font-medium text-amber-800">Return Requested</span>
                    </div>
                    <p className="mt-2 text-sm text-amber-700">
                      Your return request has been submitted and is being processed.
                    </p>
                    {order?.returnRequestedAt && (
                      <p className="mt-2 text-xs text-amber-600">
                        Requested on {formatDate(order.returnRequestedAt)}
                      </p>
                    )}
                  </div>
                ) : canRequestReturn ? (
                  <div>
                    <div className="rounded-lg bg-blue-50 p-4">
                      <p className="text-sm text-blue-800">
                        <span className="font-medium">Return window open</span> — You have until{" "}
                        {returnDeadline && formatDate(returnDeadline.toISOString())} to request a
                        return.
                      </p>
                    </div>
                    <Link
                      to={`/orders/${order._id}/return`}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z"
                        />
                      </svg>
                      Request Return
                    </Link>
                  </div>
                ) : (
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="text-sm text-gray-600">
                      {order?.trackingStatus === "cancelled"
                        ? "Cancelled orders are not eligible for return."
                        : isOrderCompleted(order?.trackingStatus)
                        ? "The return window for this order has closed."
                        : "Return option will be available once your order is delivered."}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
              <h3 className="text-base font-semibold text-gray-900">Need Help?</h3>
              <div className="mt-4 space-y-3">
                <Link
                  to="/help/orders"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 hover:underline"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  Get help with this order
                </Link>
                <Link
                  to="/contact"
                  className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 hover:underline"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  Contact seller
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Link
                to="/shop"
                className="flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-yellow-500"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                  />
                </svg>
                Continue Shopping
              </Link>
              <Link
                to="/orders"
                className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                View All Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTracker;
