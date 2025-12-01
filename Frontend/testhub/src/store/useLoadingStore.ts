import { create } from "zustand";

type LoadingState = {
  isLoading: boolean;
  message?: string;
  startLoading: (msg?: string) => void;
  stopLoading: () => void;
};

export const useLoadingStore = create<LoadingState>((set) => ({
  isLoading: false,
  message: undefined,
  startLoading: (msg) => set({ isLoading: true, message: msg }),
  stopLoading: () => set({ isLoading: false, message: undefined }),
}));
