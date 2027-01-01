import { NextRequest, NextResponse } from 'next/server';
import {
  collection,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  arrayUnion,
  orderBy,
  limit as firestoreLimit,
  Timestamp,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { requirePortalAuth } from '@/lib/firebase/adminAuth';

export type SubmissionsCollection = 'submissions' | 'submissionsv2';

export async function handleGetSubmissions(collectionName: SubmissionsCollection, req: Request | NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');

    const submissionsRef = collection(db, collectionName);

    // Preserve exact orderId lookup used by /checkout, with uppercase fallback for new A12345 IDs
    if (orderId) {
      let querySnapshot = await getDocs(query(submissionsRef, where('orderId', '==', orderId)));
      if (querySnapshot.empty && orderId.toUpperCase() !== orderId) {
        querySnapshot = await getDocs(
          query(submissionsRef, where('orderId', '==', orderId.toUpperCase()))
        );
      }
      const submissions = querySnapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      return NextResponse.json({ submissions });
    }

    // Require Firebase Auth for listing submissions in /zen
    const adminUser = await requirePortalAuth(req);
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    // Optimized /zen listing query: date-bounded & limited to avoid heavy Firestore reads
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const rawLimit = Number(searchParams.get('limit') || '50');
    const maxDocs = Number.isFinite(rawLimit)
      ? Math.min(500, Math.max(10, Math.floor(rawLimit)))
      : 50;

    const constraints: QueryConstraint[] = [];
    const dateRe = /^\d{4}-\d{2}-\d{2}$/;

    if (dateRe.test(startDate)) {
      const start = new Date(`${startDate}T00:00:00`);
      if (!Number.isNaN(start.getTime())) {
        constraints.push(where('createdAt', '>=', Timestamp.fromDate(start)));
      }
    }
    if (dateRe.test(endDate)) {
      const end = new Date(`${endDate}T23:59:59.999`);
      if (!Number.isNaN(end.getTime())) {
        constraints.push(where('createdAt', '<=', Timestamp.fromDate(end)));
      }
    }

    constraints.push(orderBy('createdAt', 'desc'));
    constraints.push(firestoreLimit(maxDocs));

    const querySnapshot = await getDocs(query(submissionsRef, ...constraints));
    const submissions = querySnapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    return NextResponse.json({
      submissions,
      count: submissions.length,
      limit: maxDocs,
    });
  } catch (error: any) {
    console.error(`Error fetching submissions from ${collectionName}:`, error);
    return NextResponse.json(
      { message: 'Error retrieving data', error: error.message },
      { status: 500 }
    );
  }
}

export async function handleDeleteSubmissions(collectionName: SubmissionsCollection, req: NextRequest) {
  try {
    const adminUser = await requirePortalAuth(req);
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in again.' }, { status: 401 });
    }

    const body = await req.json();
    const rawIds: unknown = body?.ids;
    if (!Array.isArray(rawIds)) {
      return NextResponse.json({ error: 'Expected ids array' }, { status: 400 });
    }

    const ids = Array.from(
      new Set(
        rawIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim())
          .filter(Boolean)
      )
    );

    if (ids.length === 0) {
      return NextResponse.json({ error: 'No valid submission IDs provided' }, { status: 400 });
    }
    if (ids.length > 100) {
      return NextResponse.json({ error: 'Cannot delete more than 100 leads at once' }, { status: 400 });
    }

    const batch = writeBatch(db);
    for (const id of ids) {
      batch.delete(doc(db, collectionName, id));
    }
    await batch.commit();

    return NextResponse.json({ deletedCount: ids.length });
  } catch (error: any) {
    console.error(`Error deleting submissions from ${collectionName}:`, error);
    return NextResponse.json(
      { error: error.message || 'Error deleting submissions' },
      { status: 500 }
    );
  }
}

export async function handleUpdateSubmissionStatus(collectionName: SubmissionsCollection, req: NextRequest) {
  try {
    const adminUser = await requirePortalAuth(req);
    if (!adminUser) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
    }

    const { id, status, saleValue, searchedPartFormatted } = await req.json();
    if (!id) {
      return NextResponse.json({ error: 'Missing submission ID' }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (typeof status === 'string' && status) {
      updatePayload.status = status;
      if (status === 'Approved') {
        updatePayload.convertedAt = new Date().toISOString();
      }
    }

    if (saleValue !== undefined) {
      if (saleValue === null || saleValue === '') {
        updatePayload.saleValue = null;
      } else {
        const numericValue = Number(saleValue);
        if (Number.isNaN(numericValue) || numericValue < 0) {
          return NextResponse.json({ error: 'Invalid saleValue' }, { status: 400 });
        }
        updatePayload.saleValue = numericValue;
      }
    }

    if (searchedPartFormatted !== undefined) {
      if (typeof searchedPartFormatted !== 'string' || !searchedPartFormatted.trim()) {
        return NextResponse.json({ error: 'Part information cannot be empty' }, { status: 400 });
      }
      updatePayload.searchedPartFormatted = searchedPartFormatted.trim().slice(0, 2000);
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    const docRef = doc(db, collectionName, id);
    await updateDoc(docRef, updatePayload);

    return NextResponse.json({ message: 'Updated successfully!' });
  } catch (error: any) {
    console.error(`Error updating status in ${collectionName}:`, error);
    return NextResponse.json({ error: 'Error updating status' }, { status: 500 });
  }
}

export async function handleUploadImage(collectionName: SubmissionsCollection, req: NextRequest) {
  try {
    const { id, imageUrl } = await req.json();

    if (!id || !imageUrl) {
      return NextResponse.json(
        { error: 'Missing submission ID or imageUrl' },
        { status: 400 }
      );
    }

    const docRef = doc(db, collectionName, id);

    await updateDoc(docRef, {
      partImageUrls: arrayUnion(imageUrl),
      partImageUrl: imageUrl,
    });

    return NextResponse.json({
      success: true,
      message: 'Image added successfully!',
      imageUrl,
    });
  } catch (error: any) {
    console.error(`Error updating image in ${collectionName}:`, error);
    return NextResponse.json(
      { error: error.message || 'Error updating image' },
      { status: 500 }
    );
  }
}

export async function handlePartImageUpload(collectionName: SubmissionsCollection, req: NextRequest) {
  const { id, status, imageUrl, imageBase64, imageName } = await req.json();

  if (!id) {
    return NextResponse.json({ error: 'Missing submission ID' }, { status: 400 });
  }

  try {
    const docRef = doc(db, collectionName, id);
    const updateData: Record<string, any> = {};

    if (status) updateData.status = status;
    if (imageUrl) updateData.imageUrl = imageUrl;
    if (imageBase64) updateData.imageBase64 = imageBase64;
    if (imageName) updateData.imageName = imageName;

    await updateDoc(docRef, updateData);

    return NextResponse.json({ message: 'Image uploaded successfully!' });
  } catch (error: any) {
    console.error(`Error updating submission in ${collectionName}:`, error);
    return NextResponse.json(
      { error: 'Error updating image in submission table' },
      { status: 500 }
    );
  }
}
