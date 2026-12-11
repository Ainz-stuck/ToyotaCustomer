import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Plus_Jakarta_Sans } from 'next/font/google';
import { type ReactNode, Suspense } from 'react';
import { CustomerShell } from '@/components/layout/CustomerShell';
import { getInitialVehicles } from '@/lib/supabase/vehicles-server';
import type { PortalVehicle } from '@/lib/utils/api';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Toyota Dealership',
  description: 'Explore Toyota vehicles, book a test drive and manage your customer account.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

async function ShellWithInitialVehicles({ children }: { children: ReactNode }) {
  let initialVehicles: PortalVehicle[] = [];
  try {
    initialVehicles = await getInitialVehicles();
  } catch {
    // Let client refresh fetch when cached SSR fails.
  }
  return <CustomerShell initialVehicles={initialVehicles}>{children}</CustomerShell>;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${instrumentSerif.variable}`}>
      <body>
        <Suspense fallback={<div className="customer-portal" />}>
          <ShellWithInitialVehicles>{children}</ShellWithInitialVehicles>
        </Suspense>
        <div className="film-grain" aria-hidden="true" />
      </body>
    </html>
  );
}
