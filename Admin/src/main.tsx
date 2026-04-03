import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { store } from "./store/store";
import { Provider } from "./vendor/reactRedux";

type RootErrorBoundaryState = {
  error: Error | null;
};

class RootErrorBoundary extends React.Component<
  React.PropsWithChildren,
  RootErrorBoundaryState
> {
  state: RootErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Admin panel crashed during render:", error);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-xl rounded-3xl border border-red-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">
            Admin Panel Error
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">
            The admin app hit a runtime error.
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            Refresh the page once. If this still appears, the message below is
            the exact crash we need to fix.
          </p>
          <pre className="mt-5 overflow-x-auto rounded-2xl bg-slate-950 px-4 py-3 text-xs text-slate-100">
            {this.state.error.message || "Unknown runtime error"}
          </pre>
        </div>
      </div>
    );
  }
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Admin root element '#root' was not found.");
}

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <RootErrorBoundary>
        <App />
      </RootErrorBoundary>
    </Provider>
  </StrictMode>
);
