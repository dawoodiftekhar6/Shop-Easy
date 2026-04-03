import type { OrderRecord, OrderTrackingStep, TrackingStatus } from "../Interface/Product";

export const USER_STATUS_LABELS: Record<TrackingStatus, string> = {
  placed: "Order placed",
  confirmed: "Order confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const USER_STATUS_STYLES: Record<TrackingStatus, string> = {
  placed: "border-amber-200 bg-amber-50 text-amber-700",
  confirmed: "border-blue-200 bg-blue-50 text-blue-700",
  packed: "border-violet-200 bg-violet-50 text-violet-700",
  shipped: "border-indigo-200 bg-indigo-50 text-indigo-700",
  out_for_delivery: "border-cyan-200 bg-cyan-50 text-cyan-700",
  delivered: "border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelled: "border-red-200 bg-red-50 text-red-700",
};

export const getUserStepLabel = (
  step?: Pick<OrderTrackingStep, "key" | "label" | "status"> | null
) => {
  if (!step) return "Order placed";
  if (step.key === "cancelled") return "Cancelled";
  return step.key === "delivered" && step.status !== "upcoming"
    ? "Delivered"
    : step.label;
};

export const getUserStepState = (
  step?: Pick<OrderTrackingStep, "key" | "status"> | null
) => {
  if (!step) return "upcoming" as const;
  if (step.key === "delivered" && step.status !== "upcoming") {
    return "completed" as const;
  }
  return step.status;
};

export const getUserTrackingTimeline = (timeline: OrderTrackingStep[] = []) =>
  timeline.map((step) => ({
    ...step,
    label: getUserStepLabel(step),
    status: getUserStepState(step),
  }));

export const getUserCurrentStatusLabel = (order: Pick<OrderRecord, "trackingStatus" | "trackingTimeline">) => {
  const timeline = Array.isArray(order.trackingTimeline) ? order.trackingTimeline : [];
  const currentStep =
    timeline.find((step) => step.status === "current") || timeline[timeline.length - 1];

  return currentStep
    ? getUserStepLabel(currentStep)
    : USER_STATUS_LABELS[order.trackingStatus] || "Order placed";
};

export const isOrderCompleted = (status?: TrackingStatus | string) =>
  status === "delivered";

export const canCancelOrder = (status?: TrackingStatus | string) =>
  ["placed", "confirmed", "packed"].includes(String(status || "").trim());
