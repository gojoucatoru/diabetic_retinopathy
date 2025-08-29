
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Logo } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { UserNav } from './user-nav';
import { useAuth } from '@/hooks/use-auth';


const navLinks = [
  { href: '/', label: 'Home', public: true },
  { href: '/upload', label: 'Analyze', public: false },
  { href: '/patients', label: 'All Patients', public: false },
  { href: '/register', label: 'Register Patient', public: false, loggedInLabel: 'Register Patient', loggedOutLabel: 'Register' },
  { href: '/about', label: 'About DR', public: true },
  { href: '/model-info', label: 'Model Info', public: true },
  { href: '/contact', label: 'Contact', public: true },
];

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user } = useAuth();

  const getNavLinkLabel = (link: (typeof navLinks)[0]) => {
    if (link.href === '/register') {
      return user ? link.loggedInLabel : link.loggedOutLabel;
    }
    return link.label;
  };

  const NavLink = ({ href, label }: { href: string; label: string | undefined }) => (
    <Link
      href={href}
      className={cn(
        'text-sm font-medium transition-colors hover:text-primary-foreground',
        pathname === href ? 'text-primary-foreground' : 'text-primary-foreground/70'
      )}
      onClick={() => setIsMenuOpen(false)}
    >
      {label}
    </Link>
  );
  
  const filteredNavLinks = navLinks.filter(link => {
      if (link.href === '/register') return true; // Always show register, label changes
      return link.public || !!user;
  });

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-primary shadow-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary-foreground" />
          <span className="text-xl font-bold text-primary-foreground">SightRisk</span>
        </Link>
        
        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 md:flex">
            {filteredNavLinks.map((link) => (
              <NavLink key={link.href} href={link.href} label={getNavLinkLabel(link)} />
            ))}
          </nav>

          <div className="flex items-center gap-4">
              <UserNav />
              <div className="md:hidden">
              <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                  <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary/80">
                      <Menu className="h-6 w-6" />
                      <span className="sr-only">Open menu</span>
                  </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-full max-w-xs bg-primary text-primary-foreground">
                  <SheetTitle className="sr-only">Main Menu</SheetTitle>
                  <div className="flex flex-col p-6">
                      <div className="mb-8 flex items-center justify-between">
                          <Link href="/" className="flex items-center gap-2" onClick={() => setIsMenuOpen(false)}>
                              <Logo className="h-8 w-8 text-primary-foreground" />
                              <span className="text-xl font-bold text-primary-foreground">SightRisk</span>
                          </Link>
                      </div>
                      <nav className="flex flex-col gap-6">
                      {filteredNavLinks.map((link) => (
                          <NavLink key={link.href} href={link.href} label={getNavLinkLabel(link)} />
                      ))}
                      </nav>
                      { !user && (
                         <div className="mt-6 border-t border-primary-foreground/20 pt-6">
                            <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                              <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">Login</Button>
                            </Link>
                         </div>
                      )}
                  </div>
                  </SheetContent>
              </Sheet>
              </div>
          </div>
        </div>
      </div>
    </header>
  );
}
