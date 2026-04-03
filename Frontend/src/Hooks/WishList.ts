import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type WishItem = {
  _id: string;
  name: string;
  price: number;
  image: string;
};

type WishlistState = {
  items: WishItem[];
};

const initialState: WishlistState = {
  items: [],
};

function normalizeItems(state: WishlistState) {
  if (!Array.isArray(state.items)) state.items = [];
}

type AddPayload = {
  _id: string;
  name: string;
  price: number;
  image: string;
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    addToWishlist: (state, action: PayloadAction<AddPayload>) => {
      normalizeItems(state);

      const p = action.payload;
      const id = String(p._id).trim();

      const exists = state.items.some((i) => i._id === id);
      if (exists) return;

      state.items.push({
        _id: id,
        name: p.name,
        price: Number(p.price),
        image: p.image,
      });
    },

    removeFromWishlist: (state, action: PayloadAction<string>) => {
      normalizeItems(state);

      const id = String(action.payload).trim();
      state.items = state.items.filter((i) => i._id !== id);
    },

    // ✅ One button (heart) to add/remove
    toggleWishlist: (state, action: PayloadAction<AddPayload>) => {
      normalizeItems(state);

      const p = action.payload;
      const id = String(p._id).trim();

      const index = state.items.findIndex((i) => i._id === id);
      if (index >= 0) state.items.splice(index, 1);
      else
        state.items.push({
          _id: id,
          name: p.name,
          price: Number(p.price),
          image: p.image,
        });
    },

    clearWishlist: (state) => {
      state.items = [];
    },
  },
});

export const {
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  clearWishlist,
} = wishlistSlice.actions;

export default wishlistSlice.reducer;