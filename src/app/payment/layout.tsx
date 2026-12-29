import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Payment',
  robots: { index: false, follow: false },
};

export default function PaymentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="container mx-auto px-4 py-6">{children}</div>;
}
