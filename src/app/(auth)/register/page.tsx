import type { Metadata } from "next";
import { AuthCard } from "../auth-card";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create your account"
      intro="Use the same email address you will use when paying on Selar, so your purchase is linked to you automatically."
    >
      <RegisterForm />
    </AuthCard>
  );
}
