// ===========================
// Reset Password Page — Server Component
// ===========================

import { generateMetadata } from '@/components/SEO';
import ResetPasswordForm from './ResetPasswordForm';

export const metadata = generateMetadata({
  title: 'Reset Password',
  description: 'Set a new password for your Jay Jalaram Rentals account.',
  robots: { index: false, follow: false },
});

export default function ResetPasswordPage({ searchParams }: { searchParams: { token: string } }) {
  return <ResetPasswordForm token={searchParams.token} />;
}