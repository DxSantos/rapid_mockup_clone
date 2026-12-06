import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/PasswordRecovery";

export const metadata: Metadata = { title: "Redefinir senha" };

export default async function RedefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={token?.trim() ?? ""} />;
}
