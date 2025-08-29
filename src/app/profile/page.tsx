
'use client';

import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Mail, Phone, Briefcase } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User } from 'lucide-react';

export default function ProfilePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="flex flex-col min-h-screen bg-gray-50/50">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 md:py-12 flex items-center justify-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-2xl mx-auto">
          <Card className="shadow-lg rounded-xl">
            <CardHeader className="text-center items-center flex flex-col">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarImage src={`https://i.pinimg.com/736x/cb/8e/50/cb8e500ecb812027dc784a19834c2b25.jpg`} alt={user.patientName} />
                <AvatarFallback className="text-3xl">
                  <User/>
                </AvatarFallback>
              </Avatar>
              <CardTitle className="text-3xl font-bold tracking-tight">{user.patientName}</CardTitle>
              <CardDescription>Medical Professional Profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
                <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <Briefcase className="w-5 h-5 text-primary" />
                    <div>
                        <p className="text-sm text-muted-foreground">Specialization</p>
                        <p className="font-medium">{user.specialization || 'Not specified'}</p>
                    </div>
                </div>
                 <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <Phone className="w-5 h-5 text-primary" />
                     <div>
                        <p className="text-sm text-muted-foreground">Contact</p>
                        <p className="font-medium">{user.phone || 'Details not available'}</p>
                    </div>
                </div>
                 <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <Mail className="w-5 h-5 text-primary" />
                     <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="font-medium">{user.email || 'Details not available'}</p>
                    </div>
                </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
