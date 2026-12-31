import { db } from '@/app/lib/firebase';
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
} from 'firebase/firestore';
import nodemailer from 'nodemailer';
import {
  LeadAttribution,
  formatAttributionSummary,
} from '@/lib/attribution/clientAttribution';

function generateCustomId(length = 6): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

async function getNextTargetCollection(): Promise<'submissions' | 'submissionsv2'> {
  const counterRef = doc(db, 'counters', 'submissionCounter');
  try {
    const counterDoc = await getDoc(counterRef);
    let counter = 0;
    if (!counterDoc.exists()) {
      await setDoc(counterRef, { count: 1 });
      counter = 1;
    } else {
      counter = (Number(counterDoc.data().count) || 0) + 1;
      await updateDoc(counterRef, { count: counter });
    }
    return counter % 10 <= 2 ? 'submissionsv2' : 'submissions';
  } catch (error) {
    console.error('[LeadSubmission] Counter error, defaulting to submissions:', error);
    return 'submissions';
  }
}

let cachedTransporter: nodemailer.Transporter | null = null;
function getEmailTransporter(): nodemailer.Transporter | null {
  if (!cachedTransporter && process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD) {
    cachedTransporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });
  }
  return cachedTransporter;
}

export interface ChatbotLeadInput {
  name: string;
  contact: string;
  email?: string | null;
  zipCode: string;
  searchedPartFormatted: string;
  sessionId?: string | null;
  vin?: string | null;
  attribution?: LeadAttribution;
}

export interface ChatbotLeadResult {
  id: string;
  orderId: string;
  targetCollection: 'submissions' | 'submissionsv2';
}

export async function saveChatbotLeadToSubmissions(
  input: ChatbotLeadInput
): Promise<ChatbotLeadResult> {
  const [submissionsSnapshot, submissionsV2Snapshot] = await Promise.all([
    getDocs(query(collection(db, 'submissions'), where('contact', '==', input.contact))),
    getDocs(query(collection(db, 'submissionsv2'), where('contact', '==', input.contact))),
  ]);

  let orderId: string;
  if (!submissionsSnapshot.empty) {
    orderId = submissionsSnapshot.docs[0].data().orderId || generateCustomId(6);
  } else if (!submissionsV2Snapshot.empty) {
    orderId = submissionsV2Snapshot.docs[0].data().orderId || generateCustomId(6);
  } else {
    orderId = generateCustomId(6);
  }

  const targetCollection = await getNextTargetCollection();
  const docRef = await addDoc(collection(db, targetCollection), {
    name: input.name,
    contact: input.contact,
    email: input.email || 'Not provided (Chatbot)',
    zipCode: input.zipCode,
    searchedPartFormatted: input.searchedPartFormatted,
    createdAt: new Date(),
    status: 'Pending',
    orderId,
    source: 'chatbot',
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.vin ? { vin: input.vin } : {}),
    ...(input.attribution
      ? {
          channel: input.attribution.channel,
          ...(input.attribution.gclid ? { gclid: input.attribution.gclid } : {}),
          ...(input.attribution.utm_campaign ? { utm_campaign: input.attribution.utm_campaign } : {}),
          ...(input.attribution.utm_term ? { utm_term: input.attribution.utm_term } : {}),
          attribution: input.attribution,
        }
      : {}),
  });

  return {
    id: docRef.id,
    orderId,
    targetCollection,
  };
}

export async function sendChatbotLeadEmail(
  input: ChatbotLeadInput,
  orderId: string,
  targetCollection: 'submissions' | 'submissionsv2'
): Promise<void> {
  const transporter = getEmailTransporter();
  if (!transporter) return;

  const recipientEmail = 'part@usausedautopart.com';
  const subjectPrefix =
    targetCollection === 'submissions'
      ? 'New Chatbot Lead Notification'
      : 'Exclusive New Chatbot Lead Notification';

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: recipientEmail,
    subject: `${subjectPrefix} ${orderId}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #023047; text-align: center;">${subjectPrefix}</h2>
        <p style="font-size: 15px;">A customer completed a parts quote request via the Tony website chatbot:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Order / Ref ID:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${orderId}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Name:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.name}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Phone:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.contact}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Email:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.email || 'Not provided (Chatbot)'}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">ZIP Code:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.zipCode}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Vehicle &amp; Part:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.searchedPartFormatted}</td>
          </tr>
          ${
            input.vin
              ? `<tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">VIN:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${input.vin}</td>
          </tr>`
              : ''
          }
          ${
            input.attribution
              ? `<tr>
            <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Traffic Source:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${formatAttributionSummary(input.attribution)}</td>
          </tr>`
              : ''
          }
        </table>
        <p style="font-size: 13px; color: #555;">Source: Website Chatbot (Tony) • Session: ${input.sessionId || 'N/A'}</p>
      </div>
    `,
  });
}
