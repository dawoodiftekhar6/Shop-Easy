import React, { Suspense, lazy } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import AuthScreen from "./auth/AuthScreen";
import {
  AdminAuthProvider,
  getAdminHomePath,
  useAdminAuth,
} from "./auth/AuthContext";

const Panel = lazy(() => import("./Components/Sidebar"));
const AdminsManagementPage = lazy(() => import("./Admins/AdminsManagementPage"));
const AdminProfilePage = lazy(() => import("./Account/AdminProfilePage"));
const SuperAdminDashboard = lazy(
  () => import("./Dashboard/SuperAdminDashboard")
);
const OrdersDashboard = lazy(() => import("./Orders/OrdersDashboard"));
const ReturnsDashboard = lazy(() => import("./Returns/ReturnsDashboard"));
const AddItem = lazy(() => import("./Shop/AddItem"));
const EditItem = lazy(() => import("./Shop/ItemEdit"));
const ViewItem = lazy(() => import("./Shop/ItemView"));
const ShopDashboard = lazy(() => import("./Shop/ShopDashboard"));
const HomepageSectionsPage = lazy(
  () => import("./HomepageSections/HomepageSectionsPage")
);
const UsersDashboard = lazy(() => import("./Users/UsersDashboard"));

const AuthLoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
    <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-center shadow-sm">
      <p className="text-sm font-medium text-slate-700">
        Checking admin session...
      </p>
      <p className="mt-1 text-xs text-slate-400">
        Secure access is being verified.
      </p>
    </div>
  </div>
);

const PageLoadingScreen = () => (
  <div className="flex min-h-[60vh] items-center justify-center px-4">
    <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-center shadow-sm">
      <p className="text-sm font-medium text-slate-700">Loading admin panel...</p>
      <p className="mt-1 text-xs text-slate-400">
        Preparing your workspace.
      </p>
    </div>
  </div>
);

const PanelLoadingScreen = () => (
  <div className="hidden h-screen w-64 shrink-0 border-r border-slate-100 bg-white lg:block" />
);

const LazyPage = ({ children }: React.PropsWithChildren) => (
  <Suspense fallback={<PageLoadingScreen />}>{children}</Suspense>
);

const SuperAdminRoute: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { user } = useAdminAuth();

  if (user?.role !== "super_admin") {
    return <Navigate to={getAdminHomePath(user)} replace />;
  }

  return <>{children}</>;
};

const Layout = () => {
  const { user } = useAdminAuth();
  const homePath = getAdminHomePath(user);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Suspense fallback={<PanelLoadingScreen />}>
        <div className="h-screen shrink-0">
          <Panel />
        </div>
      </Suspense>

      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-16 lg:pt-0">
        <div className="w-full p-4 sm:p-6">
          <Routes>
            <Route path="/" element={<Navigate to={homePath} replace />} />

            <Route
              path="/shop"
              element={
                <LazyPage>
                  <ShopDashboard />
                </LazyPage>
              }
            />
            <Route
              path="/shop/add"
              element={
                <LazyPage>
                  <AddItem />
                </LazyPage>
              }
            />
            <Route
              path="/shop/:id"
              element={
                <LazyPage>
                  <ViewItem />
                </LazyPage>
              }
            />
            <Route
              path="/shop/:id/edit"
              element={
                <LazyPage>
                  <EditItem />
                </LazyPage>
              }
            />

            <Route
              path="/account"
              element={
                <LazyPage>
                  <AdminProfilePage />
                </LazyPage>
              }
            />
            <Route
              path="/orders"
              element={
                <LazyPage>
                  <OrdersDashboard />
                </LazyPage>
              }
            />
            <Route
              path="/returns"
              element={
                <LazyPage>
                  <ReturnsDashboard />
                </LazyPage>
              }
            />
            <Route
              path="/dashboard"
              element={
                <SuperAdminRoute>
                  <LazyPage>
                    <SuperAdminDashboard />
                  </LazyPage>
                </SuperAdminRoute>
              }
            />
            <Route
              path="/admins"
              element={
                <SuperAdminRoute>
                  <LazyPage>
                    <AdminsManagementPage />
                  </LazyPage>
                </SuperAdminRoute>
              }
            />
            <Route
              path="/users"
              element={
                <SuperAdminRoute>
                  <LazyPage>
                    <UsersDashboard />
                  </LazyPage>
                </SuperAdminRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <LazyPage>
                  <HomepageSectionsPage />
                </LazyPage>
              }
            />

            <Route path="*" element={<Navigate to={homePath} replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const PublicAuthRoute: React.FC<{ mode: "login" | "signup" }> = ({ mode }) => {
  const { isAuthenticated, isLoading, user } = useAdminAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getAdminHomePath(user)} replace />;
  }

  return <AuthScreen mode={mode} />;
};

const ProtectedApp = () => {
  const { isAuthenticated, isLoading, user } = useAdminAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!user) {
    return <AuthLoadingScreen />;
  }

  return <Layout />;
};

const App = () => (
  <BrowserRouter>
    <AdminAuthProvider>
      <Routes>
        <Route path="/" element={<PublicAuthRoute mode="login" />} />
        <Route path="/login" element={<PublicAuthRoute mode="login" />} />
        <Route path="/signup" element={<PublicAuthRoute mode="signup" />} />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </AdminAuthProvider>
  </BrowserRouter>
);

export default App;
