import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, CheckCircle2, AlertTriangle, ChevronRight } from "lucide-react";

import { useLoginMutation } from "../Hooks/AuthLogic";
import { useAppDispatch } from "../Hooks/Hook";
import type { LoginBody, AuthResponse } from "../Interface/Product";
import { setCredentials } from "../redux/authSlice";

type LoginFormState = LoginBody & { rememberMe: boolean };
type PopupState = { open: boolean; type: "success" | "error"; message: string };

const LoginUI: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();

  const [form, setForm] = useState<LoginFormState>({
    email: "",
    password: "",
    rememberMe: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [popup, setPopup] = useState<PopupState>({
    open: false,
    type: "success",
    message: "",
  });

  const isDisabled = isLoading || submitting;

  const openPopup = (type: PopupState["type"], message: string) =>
    setPopup({ open: true, type, message });

  const closePopup = () => setPopup((p) => ({ ...p, open: false }));

  const getApiErrorMessage = (err: unknown) => {
    const e = err as any;
    return (
      e?.data?.message ||
      e?.data?.error ||
      e?.error ||
      e?.message ||
      "Login failed. Please try again."
    );
  };

  const onChange =
    (key: keyof LoginFormState) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value =
        e.target.type === "checkbox" ? e.target.checked : e.target.value;
      setForm((prev) => ({ ...prev, [key]: value }));
      if (popup.open) closePopup();
    };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    setSubmitting(true);
    try {
      if (!form.email.trim()) {
        openPopup("error", "Enter your email or mobile phone number.");
        return;
      }
      if (!form.password) {
        openPopup("error", "Enter your password.");
        return;
      }
      const payload: LoginBody = {
        email: form.email.trim(),
        password: form.password,
      };
      const res: AuthResponse = await login(payload).unwrap();
      dispatch(setCredentials({ user: res.user, token: res.token }));
      openPopup("success", res?.message || "Sign-in successful!");
    } catch (err) {
      openPopup("error", getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* ── Popup ── */}
      {popup.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/25" onClick={closePopup} />
          <div className="relative w-full max-w-[480px] rounded-[8px] border border-[#d5d9d9] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
            <button
              type="button"
              onClick={closePopup}
              className="absolute right-3 top-3 p-1 text-[#555] hover:text-[#111]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-6 pb-6 pt-7">
              <div className="flex items-start gap-3">
                {popup.type === "success" ? (
                  <CheckCircle2 className="mt-[1px] h-[22px] w-[22px] shrink-0 text-[#007600]" />
                ) : (
                  <AlertTriangle className="mt-[1px] h-[22px] w-[22px] shrink-0 text-[#c40000]" />
                )}
                <div className="flex-1">
                  <p
                    className="text-[15px] font-bold"
                    style={{
                      color:
                        popup.type === "success" ? "#007600" : "#c40000",
                    }}
                  >
                    {popup.type === "success"
                      ? "Success!"
                      : "There was a problem"}
                  </p>
                  <p className="mt-1.5 text-[14px] leading-[20px] text-[#111]">
                    {popup.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  closePopup();
                  if (popup.type === "success") navigate("/");
                }}
                className="mt-5 h-[36px] w-full rounded-[8px] border border-[#FCD200] bg-[#FFD814] text-[14px] text-[#0F1111] shadow-[0_2px_5px_rgba(213,217,217,0.5)] transition-colors hover:bg-[#F7CA00] active:border-[#F2C200] active:shadow-[0_0_0_3px_rgba(255,216,20,0.5)]"
              >
                {popup.type === "success" ? "Continue" : "Dismiss"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main ── */}
      <div className="flex flex-1 flex-col items-center px-4 pt-4 sm:pt-8">
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-5 outline-none"
        >
          <div className="flex items-baseline gap-[1px]">
            <span className="text-[34px] font-extrabold leading-none tracking-tighter text-[#0F1111]">
              shop
            </span>
            <span className="text-[34px] font-extrabold leading-none tracking-tighter text-[#FF9900]">
              .in
            </span>
          </div>
        </button>

        {/* Card */}
        <div className="w-full max-w-[520px]">
          <div className="rounded-[8px] border border-[#d5d9d9] px-[32px] py-[24px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] sm:px-[40px] sm:py-[28px]">
            <h1 className="mb-[14px] text-[28px] font-[400] leading-[1.2] text-[#111]">
              Sign in
            </h1>

            <form onSubmit={onSubmit} className="mt-4">
              {/* Email */}
              <div className="mb-[18px]">
                <label
                  htmlFor="email"
                  className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                >
                  Email or mobile phone number
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={onChange("email")}
                  disabled={isDisabled}
                  autoComplete="email"
                  autoFocus
                  required
                  className="h-[38px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[10px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                />
              </div>

              {/* Password */}
              <div className="mb-[18px]">
                <div className="mb-[4px] flex items-baseline justify-between">
                  <label
                    htmlFor="password"
                    className="text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-[13px] leading-[19px] text-[#0066c0] hover:text-[#c45500] hover:underline"
                  >
                    Forgot your password?
                  </button>
                </div>
                <input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={onChange("password")}
                  disabled={isDisabled}
                  autoComplete="current-password"
                  required
                  className="h-[38px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[10px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                />
              </div>

              {/* Sign In */}
              <button
                type="submit"
                disabled={isDisabled}
                className="mb-[16px] h-[38px] w-full rounded-[8px] border border-[#FCD200] bg-[#FFD814] text-[14px] font-medium text-[#0F1111] shadow-[0_2px_5px_rgba(213,217,217,0.5)] transition-colors hover:bg-[#F7CA00] active:border-[#F2C200] active:shadow-[0_0_0_3px_rgba(255,216,20,0.5)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDisabled ? "Signing in…" : "Sign in"}
              </button>

              {/* Keep signed in */}
              <label className="flex cursor-pointer items-start gap-[8px]">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={onChange("rememberMe")}
                  disabled={isDisabled}
                  className="mt-[3px] h-[15px] w-[15px] rounded-[2px] border border-[#888c8c] accent-[#e77600] focus:ring-1 focus:ring-[#C8F3FA]"
                />
                <span className="text-[13px] leading-[19px] text-[#111]">
                  Keep me signed in.{" "}
                  <button
                    type="button"
                    className="text-[#0066c0] hover:text-[#c45500] hover:underline"
                  >
                    Details
                    <ChevronRight className="mb-[1px] ml-[1px] inline h-[10px] w-[10px]" />
                  </button>
                </span>
              </label>
            </form>

            {/* Terms */}
            <p className="mt-[20px] text-[13px] leading-[19px] text-[#111]">
              By continuing, you agree to Shop.in's{" "}
              <button
                type="button"
                className="text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                Conditions of Use
              </button>{" "}
              and{" "}
              <button
                type="button"
                className="text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                Privacy Notice
              </button>
              .
            </p>

            {/* Need help */}
            <div className="mt-[18px]">
              <button
                type="button"
                className="group flex items-center text-[13px] text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                <ChevronRight className="mr-[2px] h-[10px] w-[10px] text-[#6F7373] transition-transform group-hover:translate-x-[1px] group-hover:text-[#c45500]" />
                Need help?
              </button>
            </div>
          </div>

          {/* ── Divider ── */}
          <div className="relative my-[22px]">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e7e7e7]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-[10px] text-[13px] text-[#767676]">
                New to Shop.in?
              </span>
            </div>
          </div>

          {/* ── Create Account ── */}
          <button
            type="button"
            onClick={() => navigate("/signup")}
            className="h-[38px] w-full rounded-[8px] border border-[#ADB1B8] border-t-[#a2a6ac] bg-gradient-to-b from-[#f7f8fa] to-[#e7e9ec] text-[14px] text-[#111] shadow-[0_1px_0_rgba(255,255,255,0.6)_inset] transition-colors hover:from-[#e7e9ec] hover:to-[#d5d9dc] active:shadow-[0_0_0_3px_#C8F3FA]"
          >
            Create your Shop.in account
          </button>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="mt-auto">
        <div className="mx-auto max-w-[700px]">
          <div className="h-[44px] bg-gradient-to-b from-transparent via-[rgba(0,0,0,0.03)] to-[rgba(0,0,0,0.08)]" />
        </div>

        <div className="bg-[#f0f2f2] pb-8 pt-5">
          <div className="mx-auto max-w-[520px] text-center">
            <div className="mb-[12px] flex items-center justify-center gap-[24px] text-[12px]">
              <button
                type="button"
                className="text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                Conditions of Use
              </button>
              <button
                type="button"
                className="text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                Privacy Notice
              </button>
              <button
                type="button"
                className="text-[#0066c0] hover:text-[#c45500] hover:underline"
              >
                Help
              </button>
            </div>
            <p className="text-[12px] text-[#555]">
              © 1996–{new Date().getFullYear()}, Shop.in, Inc. or its
              affiliates
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LoginUI;