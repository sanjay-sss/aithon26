import type { Metadata } from "next";
import AuthForm from "../AuthForm";

export const metadata: Metadata = { title: "Create account – Ninaivu" };

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
