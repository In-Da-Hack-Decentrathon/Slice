import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/domains/identity/components/login-form";

export default function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
