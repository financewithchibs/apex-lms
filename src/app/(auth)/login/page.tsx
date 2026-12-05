import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "../auth-card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthCard title="Log in" intro="Welcome back. Log in to continue your courses.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
