import AuthShell from '@/components/auth/AuthShell';
import LoginForm from '@/components/auth/LoginForm';
import { safeNextPath } from '@/lib/auth-validation';

export const metadata = {
  title: 'Sign in',
  description: 'Sign in to keep saved trains and PNRs in your RailSync account.',
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params?.next);

  return (
    <AuthShell mode="login">
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
