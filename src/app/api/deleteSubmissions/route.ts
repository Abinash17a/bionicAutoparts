import { NextRequest } from 'next/server';
import { handleDeleteSubmissions } from '../submissionsService';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return handleDeleteSubmissions('submissions', req);
}
