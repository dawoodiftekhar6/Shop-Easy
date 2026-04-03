import { configureStore, combineReducers } from "@reduxjs/toolkit";
import cartReducer from "../Hooks/CartPage";
import wishlistReducer from "../Hooks/WishList";
import { productsApi } from "../Hooks/ShopPage";
import { authApi } from "../Hooks/AuthLogic"; 
import { ordersApi } from "../Hooks/OrderLogic";
import authReducer from "../redux/authSlice";
import { persistStore,persistReducer,FLUSH,REHYDRATE,PAUSE,PERSIST, PURGE,REGISTER} from "redux-persist";
import storage from "redux-persist/lib/storage";

const rootReducer = combineReducers({
  cart: cartReducer,
  wishlist: wishlistReducer,
  auth: authReducer,

  // RTK Query reducers
  [productsApi.reducerPath]: productsApi.reducer,
  [authApi.reducerPath]: authApi.reducer, 
  [ordersApi.reducerPath]: ordersApi.reducer,
});

const persistConfig = {
  key: "root",
  storage,
  whitelist: ["cart", "wishlist", "auth"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(
      productsApi.middleware,
      authApi.middleware,
      ordersApi.middleware
    ),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
