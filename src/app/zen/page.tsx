import type { Metadata } from 'next';
import AdminSubmissionsDashboard from '../components/AdminSubmissionsDashboard';

export const metadata: Metadata = {
  title: 'Admin Dashboard',
  robots: { index: false, follow: false },
};

export default function ZenPage() {
  return <AdminSubmissionsDashboard collection="submissions" title="Admin Dashboard" />;
}
