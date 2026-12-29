import type { Metadata } from 'next';
import AdminSubmissionsDashboard from '../components/AdminSubmissionsDashboard';

export const metadata: Metadata = {
  title: 'Admin Dashboard (V2)',
  robots: { index: false, follow: false },
};

export default function Zen2Page() {
  return <AdminSubmissionsDashboard collection="submissionsv2" title="Admin Dashboard (V2)" />;
}
