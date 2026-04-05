import { AuthLayout } from "@/components/layout/auth-layout";
import { RegisterForm } from "@/domains/identity/components/register-form";

export default function RegisterPage() {
  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  );
}
