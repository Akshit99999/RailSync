import AuthShell from '@/components/auth/AuthShell';
import RegisterForm from '@/components/auth/RegisterForm';
import { safeNextPath } from '@/lib/auth-validation';

export const metadata = {
  title: 'Create account',
  description: 'Create a RailSync account for saved trains, PNRs, and role-based access.',
};

export default async function RegisterPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params?.next);

  return (
    <AuthShell mode="register">
      <RegisterForm nextPath={nextPath} />
    </AuthShell>
  );
}
