import type { AppDispatch, RootState } from "./store";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "../vendor/reactRedux";

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
