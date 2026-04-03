import { API_URL } from "../auth/api";
import { mapHomepageSectionResponse } from "../HomepageSections/logic";
import type {
  HomepageSectionsApiResponse,
  HomepageSectionsResponse,
  HomepageSectionUpdate,
  StorefrontSettingsApiResponse,
  StorefrontSettingsResponse,
  StorefrontSettingsUpdateInput,
} from "../HomepageSections/types";
import { readStoredAdminToken } from "../auth/storage";
import { createApi, fetchBaseQuery } from "../vendor/reduxToolkitQueryReact";

const toNonNegativeNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return Math.round(parsed);
};

export const homepageSectionsApi = createApi({
  reducerPath: "homepageSectionsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/api/products`,
    prepareHeaders: (headers) => {
      const token = readStoredAdminToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["HomepageSections", "StorefrontSettings"],
  endpoints: (builder) => ({
    getHomepageSections: builder.query<HomepageSectionsResponse, void>({
      query: () => "/sections/admin/assignments",
      transformResponse: (response: HomepageSectionsApiResponse) =>
        mapHomepageSectionResponse(response),
      providesTags: ["HomepageSections"],
    }),
    updateHomepageSections: builder.mutation<
      { success: boolean; updatedCount: number },
      { updates: HomepageSectionUpdate[] }
    >({
      query: (body) => ({
        url: "/sections/admin/assignments",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["HomepageSections"],
    }),
    getStorefrontSettings: builder.query<StorefrontSettingsResponse, void>({
      query: () => "/storefront-settings/admin",
      transformResponse: (response: StorefrontSettingsApiResponse) => ({
        freeDeliveryThreshold: toNonNegativeNumber(
          response?.freeDeliveryThreshold,
          499
        ),
        standardDeliveryFee: toNonNegativeNumber(
          response?.standardDeliveryFee,
          50
        ),
      }),
      providesTags: ["StorefrontSettings"],
    }),
    updateStorefrontSettings: builder.mutation<
      { success: boolean; settings: StorefrontSettingsResponse },
      StorefrontSettingsUpdateInput
    >({
      query: (body) => ({
        url: "/storefront-settings/admin",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["StorefrontSettings"],
    }),
  }),
});

export const {
  useGetHomepageSectionsQuery,
  useUpdateHomepageSectionsMutation,
  useGetStorefrontSettingsQuery,
  useUpdateStorefrontSettingsMutation,
} = homepageSectionsApi;
