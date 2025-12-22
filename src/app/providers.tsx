'use client';

import { AuthProvider } from '@/hooks/use-auth';
import { CustomChatbot } from '@/components/custom-chatbot';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <CustomChatbot />
    </AuthProvider>
  );
}
