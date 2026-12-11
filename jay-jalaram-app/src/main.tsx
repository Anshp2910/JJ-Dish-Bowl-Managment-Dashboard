import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import './index.css'
import App from './App.tsx'

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkConfigured = !!publishableKey;

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element not found');
}

const reactRoot = createRoot(root);

reactRoot.render(
  <StrictMode>
    {clerkConfigured ? (
      <ClerkProvider publishableKey={publishableKey}>
        <App clerkConfigured={true} />
      </ClerkProvider>
    ) : (
      <App clerkConfigured={false} />
    )}
  </StrictMode>,
);