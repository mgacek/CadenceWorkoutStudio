import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Cadence WebMCP — Collaborative Workout Studio',
  description: 'A public synthetic-data training workspace for composing, validating, and approving exact workout revisions.',
  openGraph: {
    title: 'Cadence WebMCP — Collaborative Workout Decisions',
    description: 'A synthetic training-decision workspace where the athlete reviews the tradeoffs.',
  },
  twitter: {
    card: 'summary',
    title: 'Cadence WebMCP — Collaborative Workout Decisions',
    description: 'A synthetic training-decision workspace where the athlete reviews the tradeoffs.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={geist.variable}>{children}</body></html>;
}
