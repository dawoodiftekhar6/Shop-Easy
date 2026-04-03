// @ts-nocheck
import { homepageSectionsApi } from "./homepageSectionsApi";
import { adminPanelApi } from "./adminPanelApi";
import { configureStore } from "../vendor/reduxToolkit";

export const store = configureStore({
  reducer: {
    [homepageSectionsApi.reducerPath]: homepageSectionsApi.reducer,
    [adminPanelApi.reducerPath]: adminPanelApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      homepageSectionsApi.middleware,
      adminPanelApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
