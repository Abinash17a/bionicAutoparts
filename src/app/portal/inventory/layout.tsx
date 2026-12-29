import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Inventory & Auto-SEO Portal',
  robots: { index: false, follow: false },
};

export default function InventoryPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
