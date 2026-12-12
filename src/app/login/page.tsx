// ===========================
// Login Page — Server Component with metadata
// ===========================

import { generateMetadata } from '@/components/SEO';
import LoginForm from './LoginForm';

export const metadata = generateMetadata({
  title: 'Sign In',
  description: 'Sign in to manage your dish & bowl rental inventory, orders, and customers.',
  robots: { index: false, follow: false },
});

export default function LoginPage() {
  return <LoginForm />;
}