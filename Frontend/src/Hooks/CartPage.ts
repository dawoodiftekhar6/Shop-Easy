import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type CartItem = {
  _id: string;
  productId?: string;
  name: string;
  price: number;
  image: string;
  qty: number;
};

type CartState = {
  items: CartItem[];
};

const initialState: CartState = {
  items: [],
};

const extractBaseProductId = (value: string) => {
  const text = String(value || "").trim();
  const objectIdMatch = text.match(/[a-f0-9]{24}/i);

  if (objectIdMatch) {
    return objectIdMatch[0];
  }

  return text.split("_")[0] || text;
};

// Reset invalid persisted cart state and backfill missing product ids.
function normalizeItems(state: CartState) {
  if (!Array.isArray(state.items)) {
    state.items = [];
    return;
  }

  state.items = state.items.map((item) => ({
    ...item,
    productId: extractBaseProductId(String(item.productId || item._id || "")),
  }));
}

type AddPayload = {
  _id: string;
  productId?: string;
  name: string;
  price: number;
  image: string;
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<AddPayload>) => {
      normalizeItems(state);

      const p = action.payload;
      const id = String(p._id).trim();

      const existing = state.items.find((i) => i._id === id);

      if (existing) {
        existing.qty += 1;
      } else {
        state.items.push({
          _id: id,
          productId: extractBaseProductId(String(p.productId || id)),
          name: p.name,
          price: Number(p.price),
          image: p.image,
          qty: 1,
        });
      }
    },

    removeFromCart: (state, action: PayloadAction<string>) => {
      normalizeItems(state);

      const id = String(action.payload).trim();
      state.items = state.items.filter((i) => i._id !== id);
    },

    increaseQty: (state, action: PayloadAction<string>) => {
      normalizeItems(state);

      const id = String(action.payload).trim();
      const item = state.items.find((i) => i._id === id);
      if (item) item.qty += 1;
    },

    decreaseQty: (state, action: PayloadAction<string>) => {
      normalizeItems(state);

      const id = String(action.payload).trim();
      const item = state.items.find((i) => i._id === id);
      if (!item) return;

      if (item.qty > 1) item.qty -= 1;
    },

    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const { addToCart, removeFromCart, increaseQty, decreaseQty, clearCart } =
  cartSlice.actions;

export default cartSlice.reducer;
