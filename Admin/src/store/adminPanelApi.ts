// @ts-nocheck
import { API_URL } from "../auth/api";
import { readStoredAdminToken } from "../auth/storage";
import { createApi, fetchBaseQuery } from "../vendor/reduxToolkitQueryReact";

export type AdminRole = "admin" | "super_admin";
export type AdminApprovalStatus = "pending" | "approved" | "rejected";

export type AdminAccount = {
  id: string;
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  pincode: string;
  email: string;
  role: AdminRole;
  approvalStatus: AdminApprovalStatus;
  blocked?: boolean;
  approvedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
  isCurrentUser?: boolean;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
};

export type RecentOrder = {
  id: string;
  orderCode: string;
  total: number;
  trackingStatus: string;
  returnStatus: string;
  createdAt: string | null;
  customer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    contact: string;
  } | null;
};

export type SuperAdminDashboardResponse = {
  summary: {
    totalAdmins: number;
    totalSuperAdmins: number;
    pendingAdmins: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockProducts: number;
    totalOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    openReturns: number;
    totalRevenue: number;
  };
  latestAdmins: AdminAccount[];
  recentOrders: RecentOrder[];
};

export type AdminProfileResponse = {
  admin: AdminAccount;
  summary: {
    totalOrders: number;
    deliveredOrders: number;
    activeOrders: number;
    openReturns: number;
    totalCustomers: number;
    totalProducts: number;
    totalRevenue: number;
  };
  recentOrders: RecentOrder[];
};

export type AdminMutationInput = {
  adminId?: string;
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  pincode: string;
  email: string;
  role: AdminRole;
  password?: string;
  confirmPassword?: string;
};

type AdminListResponse = {
  admins: AdminAccount[];
};

type SetupStatusResponse = {
  canBootstrapSuperAdmin: boolean;
  allowAdminRequestSignup: boolean;
  hasAdmins: boolean;
};

const prepareAuthHeaders = (headers: Headers) => {
  const token = readStoredAdminToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
};

export const adminPanelApi = createApi({
  reducerPath: "adminPanelApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/api/admin`,
    prepareHeaders: prepareAuthHeaders,
  }),
  tagTypes: ["SuperAdminDashboard", "AdminProfile", "AdminList"],
  endpoints: (builder) => ({
    getSuperAdminDashboard: builder.query<SuperAdminDashboardResponse, void>({
      query: () => "/dashboard",
      providesTags: ["SuperAdminDashboard"],
    }),
    getAdminProfile: builder.query<AdminProfileResponse, void>({
      query: () => "/profile",
      providesTags: ["AdminProfile"],
    }),
    getAdmins: builder.query<AdminListResponse, void>({
      query: () => "/admins",
      providesTags: ["AdminList"],
    }),
    createAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      AdminMutationInput
    >({
      query: (body) => ({
        url: "/admins",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard"],
    }),
    updateAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      AdminMutationInput
    >({
      query: ({ adminId, ...body }) => ({
        url: `/admins/${adminId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard", "AdminProfile"],
    }),
    deleteAdmin: builder.mutation<{ message: string }, string>({
      query: (adminId) => ({
        url: `/admins/${adminId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard"],
    }),
    approveAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      string
    >({
      query: (adminId) => ({
        url: `/admins/${adminId}/approve`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard", "AdminProfile"],
    }),
    rejectAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      string
    >({
      query: (adminId) => ({
        url: `/admins/${adminId}/reject`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard", "AdminProfile"],
    }),
    blockAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      string
    >({
      query: (adminId) => ({
        url: `/admins/${adminId}/block`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard", "AdminProfile"],
    }),
    unblockAdmin: builder.mutation<
      { message: string; admin: AdminAccount },
      string
    >({
      query: (adminId) => ({
        url: `/admins/${adminId}/unblock`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminList", "SuperAdminDashboard", "AdminProfile"],
    }),
    getAdminSetupStatus: builder.query<SetupStatusResponse, void>({
      query: () => ({
        url: `${API_URL}/api/admin/auth/setup-status`,
      }),
    }),
  }),
});

export const {
  useGetSuperAdminDashboardQuery,
  useGetAdminProfileQuery,
  useGetAdminsQuery,
  useCreateAdminMutation,
  useUpdateAdminMutation,
  useDeleteAdminMutation,
  useApproveAdminMutation,
  useRejectAdminMutation,
  useBlockAdminMutation,
  useUnblockAdminMutation,
  useGetAdminSetupStatusQuery,
} = adminPanelApi;
