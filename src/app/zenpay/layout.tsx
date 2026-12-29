import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Payment Portal',
  robots: { index: false, follow: false },
};

export default function ZenPayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
