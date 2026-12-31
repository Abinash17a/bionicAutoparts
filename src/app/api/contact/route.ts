import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import nodemailer from 'nodemailer';
import { db } from '../../lib/firebase';
import {
  LeadAttribution,
  formatAttributionSummary,
  sanitizeAttributionPayload,
} from '@/lib/attribution/clientAttribution';

function generateCustomId(length = 6): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
}

let emailTransporter: nodemailer.Transporter | null = null;
function getEmailTransporter(): nodemailer.Transporter | null {
  if (!emailTransporter && process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD) {
    emailTransporter = nodemailer.createTransport({
      service: 'Gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });
  }
  return emailTransporter;
}

async function sendContactLeadEmail(payload: {
  name: string;
  contact: string;
  email: string;
  zipCode: string;
  searchedPartFormatted: string;
  orderId: string;
  attribution?: LeadAttribution;
}) {
  const transporter = getEmailTransporter();
  if (!transporter) return;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: 'part@usausedautopart.com',
      subject: `New Contact Form Lead ${payload.orderId}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #023047; text-align: center;">New Contact Form Lead</h2>
          <p style="font-size: 15px;">A customer submitted a parts inquiry via the Contact page:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Order ID:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.orderId}</td>
            </tr>
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Name:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.name}</td>
            </tr>
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Phone:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.contact}</td>
            </tr>
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Email:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.email}</td>
            </tr>
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Zip Code:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.zipCode}</td>
            </tr>
            <tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Part &amp; Notes:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${payload.searchedPartFormatted}</td>
            </tr>
            ${
              payload.attribution
                ? `<tr>
              <td style="font-weight: bold; padding: 8px; border: 1px solid #ddd;">Traffic Source:</td>
              <td style="padding: 8px; border: 1px solid #ddd;">${formatAttributionSummary(payload.attribution)}</td>
            </tr>`
                : ''
            }
          </table>
          <footer style="margin-top: 20px; text-align: center; font-size: 13px; color: #888;">
            &copy; ${new Date().getFullYear()} USA Used Auto Parts. All rights reserved.
          </footer>
        </div>
      `,
    });
  } catch (error) {
    console.error('[Contact API] Failed sending notification email:', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();
    const phone = String(body?.phone || '').trim();
    const zipCode = String(body?.zipCode || '').trim();
    const year = String(body?.year || '').trim();
    const make = String(body?.make || '').trim();
    const model = String(body?.model || '').trim();
    const partRequested = String(body?.partRequested || '').trim();
    const vin = String(body?.vin || '').trim().toUpperCase();
    const partNumber = String(body?.partNumber || '').trim();
    const message = String(body?.message || '').trim();
    const attribution = sanitizeAttributionPayload(body?.attribution);

    if (!name || !email || (!message && !partRequested)) {
      return NextResponse.json(
        { message: 'Please provide your name, email, and part inquiry or message.' },
        { status: 400 }
      );
    }

    const cleanContact = phone || 'Not provided';
    const cleanZip = zipCode || 'N/A';

    const vehicleStr = [year, make, model].filter(Boolean).join(' ');
    const summaryParts = [
      vehicleStr,
      `Part: ${partRequested || 'Contact Form Inquiry'}`,
      partNumber ? `OEM #: ${partNumber}` : '',
      vin ? `VIN: ${vin}` : '',
      message ? `Notes: ${message}` : '',
    ].filter(Boolean);
    const searchedPartFormatted = summaryParts.join(' | ');

    let orderId = generateCustomId(6);
    if (cleanContact !== 'Not provided') {
      const [submissionsSnapshot, submissionsV2Snapshot] = await Promise.all([
        getDocs(query(collection(db, 'submissions'), where('contact', '==', cleanContact))),
        getDocs(query(collection(db, 'submissionsv2'), where('contact', '==', cleanContact))),
      ]);
      if (!submissionsSnapshot.empty) {
        orderId = submissionsSnapshot.docs[0].data().orderId || orderId;
      } else if (!submissionsV2Snapshot.empty) {
        orderId = submissionsV2Snapshot.docs[0].data().orderId || orderId;
      }
    }

    await addDoc(collection(db, 'submissions'), {
      name,
      contact: cleanContact,
      email,
      zipCode: cleanZip,
      searchedPartFormatted,
      createdAt: new Date(),
      status: 'Pending',
      orderId,
      source: 'contact-form',
      ...(vin ? { vin } : {}),
      ...(attribution
        ? {
            channel: attribution.channel,
            ...(attribution.gclid ? { gclid: attribution.gclid } : {}),
            ...(attribution.utm_campaign ? { utm_campaign: attribution.utm_campaign } : {}),
            ...(attribution.utm_term ? { utm_term: attribution.utm_term } : {}),
            attribution,
          }
        : {}),
    });

    waitUntil(
      sendContactLeadEmail({
        name,
        contact: cleanContact,
        email,
        zipCode: cleanZip,
        searchedPartFormatted,
        orderId,
        attribution,
      }).catch((err) => console.error('[Contact API] Background email failed:', err))
    );

    return NextResponse.json({ message: 'Message sent successfully!', orderId }, { status: 200 });
  } catch (error: any) {
    console.error('[Contact API] Error saving contact lead:', error);
    return NextResponse.json(
      { message: 'Error sending message', error: error?.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
