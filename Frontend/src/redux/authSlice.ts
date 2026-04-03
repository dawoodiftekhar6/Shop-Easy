import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "../Interface/Product";

type AuthState = {
  user: AuthUser | null;
  token: string | null;
};

type CredentialsPayload = {
  user: AuthUser;
  token: string;
};

const initialState: AuthState = {
  user: null,
  token: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<CredentialsPayload>) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
