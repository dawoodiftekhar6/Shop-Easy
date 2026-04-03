import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Info,
} from "lucide-react";
import { useSignUpMutation } from "../Hooks/AuthLogic";

const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const [signUp, { isLoading }] = useSignUpMutation();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    contact: "",
    address: "",
    pincode: "",
    email: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });

  const [submitting, setSubmitting] = useState(false);
  const [showPasswordRules, setShowPasswordRules] = useState(false);

  const [popup, setPopup] = useState<{
    open: boolean;
    type: "success" | "error";
    message: string;
  }>({
    open: false,
    type: "success",
    message: "",
  });

  const closePopup = () => setPopup((p) => ({ ...p, open: false }));

  const openPopup = (type: "success" | "error", message: string) => {
    setPopup({ open: true, type, message });
  };

  const getErrorMessage = (err: any) =>
    err?.data?.message ||
    err?.data?.error ||
    err?.error ||
    err?.message ||
    "Registration failed. Please try again.";

  const onChange =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const target = e.target;
      const value =
        target instanceof HTMLInputElement && target.type === "checkbox"
          ? target.checked
          : target.value;

      setForm((prev) => ({ ...prev, [key]: value }));

      if (popup.open) closePopup();
    };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isLoading) return;

    setSubmitting(true);

    try {
      if (!form.firstName.trim()) {
        openPopup("error", "Enter your first name.");
        return;
      }
      if (!form.lastName.trim()) {
        openPopup("error", "Enter your last name.");
        return;
      }
      if (!form.email.trim()) {
        openPopup("error", "Enter your email.");
        return;
      }
      if (!form.password) {
        openPopup("error", "Enter a password.");
        return;
      }
      if (form.password.length < 6) {
        openPopup("error", "Passwords must be at least 6 characters.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        openPopup("error", "Passwords do not match.");
        return;
      }
      if (!form.contact.trim()) {
        openPopup("error", "Enter your mobile number.");
        return;
      }
      if (!form.address.trim()) {
        openPopup("error", "Enter your address.");
        return;
      }
      if (!/^\d{4,10}$/.test(form.pincode.trim())) {
        openPopup("error", "Enter a valid pincode.");
        return;
      }
      if (!form.terms) {
        openPopup("error", "Please accept the Conditions of Use and Privacy Notice.");
        return;
      }

      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        contact: form.contact.trim(),
        address: form.address.trim(),
        pincode: form.pincode.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      };

      await signUp(payload).unwrap();
      openPopup("success", "Account created successfully! Redirecting to sign in...");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      openPopup("error", getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = isLoading || submitting;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* ── Popup ── */}
      {popup.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/25" onClick={closePopup} />
          <div className="relative w-full max-w-[560px] rounded-[8px] border border-[#d5d9d9] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
            <button
              type="button"
              onClick={closePopup}
              className="absolute right-3 top-3 p-1 text-[#555] hover:text-[#111]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-8 pb-8 pt-8">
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
                      color: popup.type === "success" ? "#007600" : "#c40000",
                    }}
                  >
                    {popup.type === "success" ? "Success!" : "There was a problem"}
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
                  if (popup.type === "success") navigate("/login");
                }}
                className="mt-5 h-[38px] w-full rounded-[8px] border border-[#FCD200] bg-[#FFD814] text-[14px] text-[#0F1111] shadow-[0_2px_5px_rgba(213,217,217,0.5)] transition-colors hover:bg-[#F7CA00] active:border-[#F2C200] active:shadow-[0_0_0_3px_rgba(255,216,20,0.5)]"
              >
                {popup.type === "success" ? "Continue to Sign In" : "Dismiss"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main ── */}
      <div className="flex flex-1 flex-col items-center px-4 pt-4 sm:pt-6">
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-5 outline-none"
        >
          <div className="flex items-baseline gap-[1px]">
            <span className="text-[36px] font-extrabold leading-none tracking-tighter text-[#0F1111]">
              shop
            </span>
            <span className="text-[36px] font-extrabold leading-none tracking-tighter text-[#FF9900]">
              .in
            </span>
          </div>
        </button>

        {/* Card */}
        <div className="w-full max-w-[700px]">
          <div className="rounded-[8px] border border-[#d5d9d9] px-[40px] py-[30px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] sm:px-[48px] sm:py-[36px]">
            <h1 className="mb-[20px] text-[28px] font-[400] leading-[1.2] text-[#111]">
              Create account
            </h1>

            <form onSubmit={onSubmit} className="mt-5">
              {/* First Name & Last Name Row */}
              <div className="mb-[16px] grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={form.firstName}
                    onChange={onChange("firstName")}
                    disabled={isDisabled}
                    placeholder="First name"
                    required
                    autoFocus
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lastName"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={form.lastName}
                    onChange={onChange("lastName")}
                    disabled={isDisabled}
                    placeholder="Last name"
                    required
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>
              </div>

              {/* Mobile & Email Row */}
              <div className="mb-[16px] grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Mobile number
                  </label>
                  <input
                    id="contact"
                    type="tel"
                    value={form.contact}
                    onChange={onChange("contact")}
                    disabled={isDisabled}
                    placeholder="10-digit mobile number"
                    required
                    pattern="[0-9]{10}"
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={onChange("email")}
                    disabled={isDisabled}
                    placeholder="Email"
                    autoComplete="email"
                    required
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>
              </div>

              {/* Password & Confirm Password Row */}
              <div className="mb-[16px] grid grid-cols-2 gap-4">
                <div>
                  <div className="mb-[4px] flex items-baseline justify-between">
                    <label
                      htmlFor="password"
                      className="text-[14px] font-bold leading-[20px] text-[#111]"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPasswordRules((p) => !p)}
                      className="group flex items-center gap-0.5 text-[11px] text-[#0066c0] hover:text-[#c45500] hover:underline"
                      title="Password information"
                    >
                      <Info className="h-3 w-3" />
                    </button>
                  </div>
                  <input
                    id="password"
                    type="password"
                    value={form.password}
                    onChange={onChange("password")}
                    disabled={isDisabled}
                    placeholder="At least 6 characters"
                    required
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Re-enter password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    onChange={onChange("confirmPassword")}
                    disabled={isDisabled}
                    placeholder="Re-enter password"
                    required
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>
              </div>

              {/* Password Rules Alert (spans full width) */}
              {showPasswordRules && (
                <div className="mb-[16px] rounded-[4px] border border-[#FBD769] bg-[#FFFAE6] p-3">
                  <p className="text-[12px] leading-[18px] text-[#111]">
                    Passwords must be at least 6 characters.
                  </p>
                </div>
              )}

              {/* Address + Pincode */}
              <div className="mb-[16px] grid grid-cols-1 gap-4 sm:grid-cols-[1fr_180px]">
                <div>
                <label
                  htmlFor="address"
                  className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                >
                  Address
                </label>
                <textarea
                  id="address"
                  value={form.address}
                  onChange={onChange("address")}
                  disabled={isDisabled}
                  placeholder="Enter your full address"
                  required
                  rows={3}
                  className="w-full resize-none rounded-[4px] border border-[#888C8C] bg-white px-[12px] py-[10px] text-[14px] leading-[20px] text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                />
                </div>

                <div>
                  <label
                    htmlFor="pincode"
                    className="mb-[4px] block text-[14px] font-bold leading-[20px] text-[#111]"
                  >
                    Pincode
                  </label>
                  <input
                    id="pincode"
                    type="text"
                    value={form.pincode}
                    onChange={onChange("pincode")}
                    disabled={isDisabled}
                    placeholder="110001"
                    required
                    inputMode="numeric"
                    pattern="[0-9]{4,10}"
                    className="h-[40px] w-full rounded-[4px] border border-[#888C8C] bg-white px-[12px] text-[14px] leading-normal text-[#0F1111] outline-none transition-shadow placeholder:text-[#6F7373] focus:border-[#e77600] focus:shadow-[0_0_0_3px_#C8F3FA,0_1px_2px_rgba(15,17,17,0.15)_inset] disabled:bg-[#F2F3F3] disabled:text-[#6F7373]"
                  />
                </div>
              </div>

              {/* Terms checkbox */}
              <label className="mb-[20px] flex cursor-pointer items-start gap-[8px]">
                <input
                  type="checkbox"
                  checked={form.terms}
                  onChange={onChange("terms")}
                  disabled={isDisabled}
                  required
                  className="mt-[3px] h-[15px] w-[15px] rounded-[2px] border border-[#888c8c] accent-[#e77600] focus:ring-1 focus:ring-[#C8F3FA]"
                />
                <span className="text-[13px] leading-[19px] text-[#111]">
                  I agree to the Shop.in{" "}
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
                </span>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isDisabled}
                className="mb-[16px] h-[40px] w-full rounded-[8px] border border-[#FCD200] bg-[#FFD814] text-[14px] font-medium text-[#0F1111] shadow-[0_2px_5px_rgba(213,217,217,0.5)] transition-colors hover:bg-[#F7CA00] active:border-[#F2C200] active:shadow-[0_0_0_3px_rgba(255,216,20,0.5)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDisabled ? "Creating account…" : "Create your Shop.in account"}
              </button>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={() => navigate("/login")}
                disabled={isDisabled}
                className="h-[40px] w-full rounded-[8px] border border-[#ADB1B8] border-t-[#a2a6ac] bg-gradient-to-b from-[#f7f8fa] to-[#e7e9ec] text-[14px] text-[#111] shadow-[0_1px_0_rgba(255,255,255,0.6)_inset] transition-colors hover:from-[#e7e9ec] hover:to-[#d5d9dc] active:shadow-[0_0_0_3px_#C8F3FA] disabled:opacity-50"
              >
                Cancel
              </button>
            </form>
          </div>

          {/* ── Divider ── */}
          <div className="relative my-[24px]">
            <div className="relative flex justify-center">
              <span className="bg-white px-[10px] text-[13px] text-[#767676]">
                Already have an account?
              </span>
            </div>
          </div>

          {/* ── Sign In Link ── */}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="group flex h-[40px] w-full items-center justify-center gap-1 rounded-[8px] border border-[#ADB1B8] bg-white text-[14px] text-[#111] shadow-[0_1px_0_rgba(255,255,255,0.6)_inset] transition-colors hover:bg-[#F7FAFA] active:shadow-[0_0_0_3px_#C8F3FA]"
          >
            Sign in
            <ChevronRight className="h-4 w-4 text-[#6F7373] transition-transform group-hover:translate-x-[1px] group-hover:text-[#111]" />
          </button>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="mt-auto">
        <div className="mx-auto max-w-[900px]">
          <div className="h-[44px] bg-gradient-to-b from-transparent via-[rgba(0,0,0,0.03)] to-[rgba(0,0,0,0.08)]" />
        </div>

        <div className="bg-[#f0f2f2] pb-8 pt-5">
          <div className="mx-auto max-w-[700px] text-center">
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
              © 1996–{new Date().getFullYear()}, Shop.in, Inc. or its affiliates
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SignUp;
