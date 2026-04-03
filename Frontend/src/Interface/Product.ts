export interface Product {
  _id: string;
  name: string;
  price: number;
  image: string;
}

export interface ShopProps {
  products: Product[];
}

export interface SignUpBody {
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  pincode: string;
  email: string;
  password: string;
  confirmPassword: string;
  role?: "customer" | "admin";
}

export interface SavedAddress {
  _id?: string;
  label?: string;
  address: string;
  contactNumber: string;
  alternateContactNumber?: string;
}

export interface LoginBody {
  email: string;
  password: string;
  role?: "customer" | "admin";
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  pincode?: string;
  addresses?: SavedAddress[];
  alternateContactNumber?: string;
  email: string;
  role?: "customer" | "admin";
}

export interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface CreateOrderBody {
  userId: string;
  orderType?: "buy_now" | "cart_checkout";
  shipping?: number;
  paymentMethod?: "COD" | "ONLINE";
  shippingAddress?: {
    address: string;
    contactNumber: string;
    alternateContactNumber?: string;
  };
  items: {
    productId: string;
    name?: string;
    qty: number;
    image?: string;
  }[];
}

export type ReturnStatus =
  | "not_requested"
  | "requested"
  | "approved"
  | "rejected"
  | "completed";

export type TrackingStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface OrderTrackingStep {
  key: TrackingStatus;
  label: string;
  description: string;
  status: "completed" | "current" | "upcoming";
  completedAt: string | null;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderRecord {
  _id: string;
  orderCode?: string;
  userId: string;
  orderType: "buy_now" | "cart_checkout";
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  shippingAddress?: {
    address: string;
    contactNumber: string;
    alternateContactNumber?: string;
  };
  paymentMethod?: "COD" | "ONLINE";
  paymentStatus?: "pending" | "cod_pending" | "paid" | "failed";
  returnStatus?: ReturnStatus;
  returnReason?: string;
  returnRequestedAt?: string | null;
  returnWindowEndsAt?: string | null;
  returnEligible?: boolean;
  trackingStatus: TrackingStatus;
  trackingTimeline: OrderTrackingStep[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderResponse {
  message: string;
  order: OrderRecord;
}

export interface GetOrderByIdArgs {
  orderId: string;
  userId: string;
}

export interface SingleOrderResponse {
  order: OrderRecord;
}

export interface UserOrdersArgs {
  userId: string;
}

export interface UserOrdersResponse {
  orders: OrderRecord[];
}
