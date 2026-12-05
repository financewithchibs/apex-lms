import type { Metadata } from "next";
import { AuthCard } from "../auth-card";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password" intro="Enter your email and we will send you a link to choose a new password.">
      <ForgotForm />
    </AuthCard>
  );
}
