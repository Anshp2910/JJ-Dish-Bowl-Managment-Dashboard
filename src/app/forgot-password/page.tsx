// ===========================
// Forgot Password Page — Server Component with metadata
// ===========================

import { generateMetadata } from '@/components/SEO';
import ForgotPasswordForm from './ForgotPasswordForm';

export const metadata = generateMetadata({
  title: 'Forgot Password',
  description: 'Reset your Jay Jalaram Rentals account password.',
  robots: { index: false, follow: false },
});

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}