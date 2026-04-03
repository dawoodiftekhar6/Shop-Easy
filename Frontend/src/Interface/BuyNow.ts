export interface ProductUI {
  _id: string;
  name: string;
  price: number | string;
  actualPrice?: number | string;
  mrp?: number | string;
  discount?: number | string;
  image?: string;
  images?: string[];
  sizes?: string[];
  description?: string;
  rating?: number | string;
  stock?: number | string;
}

export interface AddressUI {
  _id?: string;
  id?: string;
  label?: string;
  address?: string;
  contact?: string;
  phone?: string;
  mobile?: string;
  contactNumber?: string;
  alternateContactNumber?: string;
  altPhone?: string;
  alternatePhone?: string;
  secondaryPhone?: string;
  line1?: string;
  line2?: string;
  addressLine1?: string;
  addressLine2?: string;
  area?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string | number;
  zip?: string | number;
  landmark?: string;
}

export interface UserProfile {
  _id?: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  contact?: string;
  phone?: string;
  mobile?: string;
  alternateContactNumber?: string;
  address?: string | AddressUI;
  addresses?: AddressUI[];
}

export interface SavedAddressUI {
  _id: string;
  label: string;
  address: string;
  contactNumber: string;
  alternateContactNumber?: string;
  isDefault: boolean;
  isRemovable: boolean;
}

export type PaymentMethod = "COD" | "ONLINE";

export interface NewAddressForm {
  address: string;
  contactNumber: string;
  alternateContactNumber: string;
}
