import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  CreateOrderBody,
  GetOrderByIdArgs,
  OrderResponse,
  SingleOrderResponse,
  UserOrdersArgs,
  UserOrdersResponse,
} from "../Interface/Product";

export const ordersApi = createApi({
  reducerPath: "ordersApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "http://localhost:5000/api",
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as { auth?: { token?: string | null } })?.auth?.token;

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      return headers;
    },
  }),
  endpoints: (builder) => ({
    createOrder: builder.mutation<OrderResponse, CreateOrderBody>({
      query: (body) => ({
        url: "/orders",
        method: "POST",
        body,
      }),
    }),
    getOrderById: builder.query<SingleOrderResponse, GetOrderByIdArgs>({
      query: ({ orderId, userId }) => ({
        url: `/orders/${orderId}`,
        params: { userId },
      }),
    }),
    getUserOrders: builder.query<UserOrdersResponse, UserOrdersArgs>({
      query: ({ userId }) => ({
        url: "/orders",
        params: { userId },
      }),
    }),
    requestReturn: builder.mutation<
      OrderResponse,
      { orderId: string; reason?: string }
    >({
      query: ({ orderId, reason }) => ({
        url: `/orders/${orderId}/return`,
        method: "POST",
        body: { reason },
      }),
    }),
    cancelOrder: builder.mutation<OrderResponse, { orderId: string }>({
      query: ({ orderId }) => ({
        url: `/orders/${orderId}/cancel`,
        method: "POST",
      }),
    }),
  }),
});

export const {
  useCreateOrderMutation,
  useGetOrderByIdQuery,
  useGetUserOrdersQuery,
  useRequestReturnMutation,
  useCancelOrderMutation,
} = ordersApi;
