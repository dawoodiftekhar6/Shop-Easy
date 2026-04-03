import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { API_URL, readErrorMessage } from "./api";
import { getAdminHomePath, useAdminAuth } from "./AuthContext";
import { useGetAdminSetupStatusQuery } from "../store/adminPanelApi";

type AuthMode = "login" | "signup";

type AuthScreenProps = {
  mode: AuthMode;
};

type LocationState = {
  from?: string;
};

const initialSignupForm = {
  firstName: "",
  lastName: "",
  contact: "",
  address: "",
  pincode: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const initialLoginForm = {
  email: "",
  password: "",
};

type InputFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  icon: React.ElementType;
  label: string;
};

const InputField: React.FC<InputFieldProps> = ({
  icon: Icon,
  label,
  ...inputProps
}) => (
  <div className="group">
    <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
      {label}
    </label>
    <div className="relative flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white transition-all hover:border-slate-400 focus-within:border-blue-500 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.12)]">
      <span className="pointer-events-none flex items-center pl-3 text-slate-400">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <input
        {...inputProps}
        className="w-full bg-transparent px-3 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
      />
    </div>
  </div>
);

type PasswordFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  show: boolean;
  onToggle: () => void;
};

const PasswordField: React.FC<PasswordFieldProps> = ({
  label,
  show,
  onToggle,
  ...inputProps
}) => (
  <div className="group">
    <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">
      {label}
    </label>
    <div className="relative flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white transition-all hover:border-slate-400 focus-within:border-blue-500 focus-within:shadow-[0_0_0_3px_rgba(59,130,246,0.12)]">
      <span className="pointer-events-none flex items-center pl-3 text-slate-400">
        <Lock className="h-[18px] w-[18px]" />
      </span>
      <input
        {...inputProps}
        type={show ? "text" : "password"}
        className="w-full bg-transparent px-3 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
      />
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center pr-3 text-slate-400 transition hover:text-slate-600"
      >
        {show ? (
          <EyeOff className="h-[18px] w-[18px]" />
        ) : (
          <Eye className="h-[18px] w-[18px]" />
        )}
      </button>
    </div>
  </div>
);

const AuthScreen: React.FC<AuthScreenProps> = ({ mode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAdminAuth();
  const { data: setupStatus } = useGetAdminSetupStatusQuery();

  const [loginForm, setLoginForm] = React.useState(initialLoginForm);
  const [signupForm, setSignupForm] = React.useState(initialSignupForm);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const requestedRedirect =
    typeof (location.state as LocationState | null)?.from === "string"
      ? (location.state as LocationState).from || ""
      : "";

  const handleLoginChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setLoginForm((current) => ({ ...current, [name]: value }));
  };

  const handleSignupChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setSignupForm((current) => ({ ...current, [name]: value }));
  };

  const submitAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (
      mode === "signup" &&
      signupForm.password !== signupForm.confirmPassword
    ) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);

      const authPath =
        mode === "signup" ? "/api/admin/auth/signup" : "/api/admin/auth/login";
      const legacyPath =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload = mode === "signup" ? signupForm : loginForm;

      const requestOptions = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      };

      let response = await fetch(`${API_URL}${authPath}`, requestOptions);

      if (response.status === 404) {
        response = await fetch(`${API_URL}${legacyPath}`, requestOptions);
      }

      if (!response.ok) {
        throw new Error(
          await readErrorMessage(
            response,
            mode === "signup" ? "Signup failed" : "Login failed"
          )
        );
      }

      const data = await response.json();

      if (mode === "signup" && data?.requiresApproval && !data?.token) {
        navigate("/login", { replace: true });
        return;
      }

      if (
        !data?.token ||
        !["admin", "super_admin"].includes(data?.user?.role ?? "customer")
      ) {
        throw new Error(
          data?.message || "This account does not have admin access."
        );
      }

      setSession({ token: data.token, user: data.user });
      navigate(requestedRedirect || getAdminHomePath(data.user), {
        replace: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const isLogin = mode === "login";
  const canBootstrapSuperAdmin = setupStatus?.canBootstrapSuperAdmin === true;
  const signupSubheading = canBootstrapSuperAdmin
    ? "Super admin uses the same profile fields as admin."
    : "Admin signup uses the same profile fields as super admin.";

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f3f6]">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <ShoppingBag className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Easy<span className="text-blue-600">Shop</span>
            </span>
          </Link>

          <div className="flex items-center gap-1.5 text-sm text-slate-500">
            <ShieldCheck className="h-4 w-4 text-green-600" />
            <span className="hidden sm:inline">Secure Admin Portal</span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:py-12">
        <div
          className={`w-full ${
            isLogin ? "max-w-[520px]" : "max-w-[920px]"
          } overflow-hidden rounded-sm bg-white shadow-[0_2px_12px_rgba(0,0,0,0.08)]`}
        >
          {isLogin ? (
            <div className="px-6 py-8 sm:px-10 sm:py-10">
              <h1 className="text-[22px] font-bold text-slate-900">Sign In</h1>
              <p className="mt-1 text-sm text-slate-500">
                Admin and super admin access only
              </p>

              {error && (
                <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] leading-5 text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={submitAuth} className="mt-6 space-y-4">
                <InputField
                  icon={Mail}
                  label="Email"
                  name="email"
                  type="email"
                  value={loginForm.email}
                  onChange={handleLoginChange}
                  placeholder="admin@easyshop.com"
                  autoComplete="email"
                  required
                />

                <PasswordField
                  label="Password"
                  name="password"
                  value={loginForm.password}
                  onChange={handleLoginChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  show={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                  required
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="relative mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#f7ca65] to-[#f0a531] px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Signing in..." : "Sign In"}
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <p className="mt-5 text-center text-[11px] leading-4 text-slate-400">
                By continuing, you agree to EasyShop&apos;s{" "}
                <span className="cursor-pointer text-blue-600 hover:underline">
                  Terms of Use
                </span>{" "}
                and{" "}
                <span className="cursor-pointer text-blue-600 hover:underline">
                  Privacy Policy
                </span>
                .
              </p>

              <div className="relative my-7">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-4 text-xs text-slate-400">
                    New to EasyShop?
                  </span>
                </div>
              </div>

              <Link
                to="/signup"
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
              >
                Create account
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr]">
              <div className="relative hidden flex-col justify-between overflow-hidden bg-blue-600 p-8 text-white md:flex">
                <div>
                  <h2 className="text-[26px] font-bold leading-snug">
                    {setupStatus?.canBootstrapSuperAdmin
                      ? "Create the first super admin"
                      : "Request admin access"}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-blue-100">
                    {setupStatus?.canBootstrapSuperAdmin
                      ? "This setup is only for the first account. After that, admins can request access and wait for approval."
                      : "Submit your admin details. Your account will appear in the super admin dashboard for approval."}
                  </p>
                </div>

                <div className="mt-8 flex justify-center opacity-80">
                  <svg
                    width="160"
                    height="160"
                    viewBox="0 0 160 160"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r="78"
                      stroke="white"
                      strokeOpacity="0.15"
                      strokeWidth="4"
                    />
                    <circle
                      cx="80"
                      cy="55"
                      r="28"
                      fill="white"
                      fillOpacity="0.12"
                    />
                    <path
                      d="M40 130c0-22 18-40 40-40s40 18 40 40"
                      stroke="white"
                      strokeOpacity="0.15"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M68 53l8 8 16-16"
                      stroke="white"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <Link
                  to="/login"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded border border-white px-4 py-3 text-sm font-semibold transition hover:bg-white hover:text-blue-600"
                >
                  Existing admin? Log In
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="px-6 py-8 sm:px-10 sm:py-10">
                <div className="mb-6 md:hidden">
                  <p className="mt-1 text-sm text-slate-500">
                    {signupSubheading}
                  </p>
                </div>

                {error && (
                  <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] leading-5 text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={submitAuth} className="space-y-4">
                
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      icon={User}
                      label="First Name"
                      name="firstName"
                      value={signupForm.firstName}
                      onChange={handleSignupChange}
                      placeholder="John"
                      autoComplete="given-name"
                      required
                    />
                    <InputField
                      icon={User}
                      label="Last Name"
                      name="lastName"
                      value={signupForm.lastName}
                      onChange={handleSignupChange}
                      placeholder="Doe"
                      autoComplete="family-name"
                      required
                    />
                  </div>

                  <InputField
                    icon={Phone}
                    label="Mobile Number"
                    name="contact"
                    value={signupForm.contact}
                    onChange={handleSignupChange}
                    placeholder="9876543210"
                    autoComplete="tel"
                    required
                  />

                  <InputField
                    icon={MapPin}
                    label="Address"
                    name="address"
                    value={signupForm.address}
                    onChange={handleSignupChange}
                    placeholder="Admin office address"
                    autoComplete="street-address"
                    required
                  />

                  <InputField
                    icon={MapPin}
                    label="Pincode"
                    name="pincode"
                    value={signupForm.pincode}
                    onChange={handleSignupChange}
                    placeholder="110001"
                    autoComplete="postal-code"
                    required
                  />

                  <InputField
                    icon={Mail}
                    label="Email"
                    name="email"
                    type="email"
                    value={signupForm.email}
                    onChange={handleSignupChange}
                    placeholder="admin@easyshop.com"
                    autoComplete="email"
                    required
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <PasswordField
                      label="Password"
                      name="password"
                      value={signupForm.password}
                      onChange={handleSignupChange}
                      placeholder="Min 6 characters"
                      autoComplete="new-password"
                      show={showPassword}
                      onToggle={() => setShowPassword((prev) => !prev)}
                      required
                    />
                    <PasswordField
                      label="Confirm Password"
                      name="confirmPassword"
                      value={signupForm.confirmPassword}
                      onChange={handleSignupChange}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      show={showConfirmPassword}
                      onToggle={() => setShowConfirmPassword((prev) => !prev)}
                      required
                    />
                  </div>

                  <p className="!mt-3 text-[11px] leading-4 text-slate-400">
                    By signing up, you agree to EasyShop&apos;s{" "}
                    <span className="cursor-pointer text-blue-600 hover:underline">
                      Terms of Use
                    </span>{" "}
                    and{" "}
                    <span className="cursor-pointer text-blue-600 hover:underline">
                      Privacy Policy
                    </span>
                    .
                  </p>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="relative flex w-full items-center justify-center gap-2 rounded-lg bg-[#fb641b] px-4 py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "Submitting..."
                      : canBootstrapSuperAdmin
                      ? "Create Super Admin Account"
                      : "Request Admin Account"}
                    {!submitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>

                <div className="mt-6 text-center text-sm text-slate-500 md:hidden">
                  Already have an admin account?{" "}
                  <Link
                    to="/login"
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Sign in
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4">
        <p className="text-center text-xs text-slate-400">
          © {new Date().getFullYear()} EasyShop. Admin panel — internal use
          only.
        </p>
      </footer>
    </div>
  );
};

export default AuthScreen;