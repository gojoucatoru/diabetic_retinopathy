
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { loginSchema, type LoginValues } from '@/lib/types';
import { loginProfessional } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export function LoginForm() {
    const router = useRouter();
    const { toast } = useToast();
    const { login } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<LoginValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            phone: '',
            password: '',
        }
    });

    const onSubmit = async (values: LoginValues) => {
        setIsSubmitting(true);
        const result = await loginProfessional(values);
        setIsSubmitting(false);

        if (result.error || !result.user) {
            toast({
                variant: 'destructive',
                title: 'Login Failed',
                description: result.message,
            });
        } else {
            login(result.user);
            toast({
                title: 'Login Successful',
                description: 'Redirecting to analysis page...',
            });
            router.push('/upload');
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                                <Input type="tel" placeholder="e.g., +1234567890" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Password</FormLabel>
                            <FormControl>
                                <Input type="password" placeholder="Enter your password" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <Button type="submit" className="w-full bg-accent hover:bg-accent/90" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Logging in...
                        </>
                    ) : 'Login'}
                </Button>

                <div className="text-center text-sm">
                    <p className="text-muted-foreground">
                        Don&apos;t have an account?{' '}
                        <Link href="/register" className="font-semibold text-primary hover:underline">
                           Register here
                        </Link>
                    </p>
                </div>
            </form>
        </Form>
    );
}
