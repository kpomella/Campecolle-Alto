import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import {
  FineNotice,
  MaintenanceTicket,
  MeetingRecord,
  MonthlyInspection,
  UserRole,
} from '../types';

export interface NotificationSettings {
  webhookUrl: string;
  enabled: boolean;
}

interface AllowlistDoc {
  email: string;
  role?: UserRole;
  unitNumber?: string | null;
}

export async function getNotificationSettings(): Promise<NotificationSettings> {
  const snap = await getDoc(doc(db, 'settings', 'notifications'));
  if (!snap.exists()) {
    return { webhookUrl: '', enabled: false };
  }
  const data = snap.data() as Partial<NotificationSettings>;
  return {
    webhookUrl: data.webhookUrl || '',
    enabled: Boolean(data.enabled && data.webhookUrl),
  };
}

async function fetchAllowlist(): Promise<AllowlistDoc[]> {
  const snap = await getDocs(collection(db, 'allowlist'));
  return snap.docs
    .map((d) => ({
      email: d.id.trim(),
      ...(d.data() as { role?: UserRole; unitNumber?: string | null }),
    }))
    .filter((entry) => entry.email.includes('@'));
}

async function postEmailWebhook(
  bcc: string[],
  subject: string,
  body: string
): Promise<{ sent: boolean; recipientCount: number; reason?: string }> {
  const settings = await getNotificationSettings();
  if (!settings.enabled || !settings.webhookUrl) {
    return {
      sent: false,
      recipientCount: 0,
      reason: 'Email webhook is not enabled in Units & Users.',
    };
  }
  if (bcc.length === 0) {
    return { sent: false, recipientCount: 0, reason: 'No matching recipients found.' };
  }

  // Use text/plain + no-cors so Google Apps Script Web App accepts browser POSTs cleanly
  await fetch(settings.webhookUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ bcc, subject, body }),
  });

  return { sent: true, recipientCount: bcc.length };
}

export async function sendInspectionPublishedAlert(
  report: MonthlyInspection
): Promise<{ sent: boolean; recipientCount: number; reason?: string }> {
  const allowlist = await fetchAllowlist();
  const emails = allowlist.map((e) => e.email);

  const allItems = [...report.infrastructureItems, ...report.poolItems];
  const passCount = allItems.filter((i) => i.status === 'pass').length;
  const attnCount = allItems.filter((i) => i.status === 'attn').length;
  const failCount = allItems.filter((i) => i.status === 'fail').length;

  const subject = `Campecolle Alto — Monthly Inspection Report Ready (${report.reportingPeriod})`;
  const body = [
    `Hello Campecolle Alto Community,`,
    ``,
    `The Monthly Property Inspection Report for ${report.reportingPeriod} has been completed and published by ${report.managerName}.`,
    ``,
    `Inspection Date: ${report.inspectionDate}`,
    `Checklist Summary: ${passCount} Pass · ${attnCount} Attention · ${failCount} Fail`,
    report.summaryNotes ? `\nSummary Notes:\n${report.summaryNotes}` : '',
    report.contractorEscalations
      ? `\nContractor Escalations:\n${report.contractorEscalations}`
      : '',
    ``,
    `View the full report and photos in the Community Portal:`,
    `https://campecollealto.com/inspections`,
    ``,
    `— Campecolle Alto Community Portal`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  return postEmailWebhook(emails, subject, body);
}

export async function sendNewTicketAlert(
  ticket: MaintenanceTicket
): Promise<{ sent: boolean; recipientCount: number; reason?: string }> {
  const allowlist = await fetchAllowlist();
  const staffRoles: UserRole[] = ['property_manager', 'administrator', 'committee'];
  const emails = allowlist
    .filter((e) => e.role && staffRoles.includes(e.role))
    .map((e) => e.email);

  const subject = `Campecolle Alto — New Work Ticket: ${ticket.title}`;
  const body = [
    `A new common-area work ticket has been submitted in the Campecolle Alto Portal.`,
    ``,
    `Title: ${ticket.title}`,
    `Location: ${ticket.location}`,
    `Reported By: ${ticket.reporterName}${ticket.unitNumber ? ` (Unit ${ticket.unitNumber})` : ''}`,
    `Auto-Recommended Article 26 Tier: ${ticket.tier.toUpperCase()}`,
    ``,
    `Description:`,
    ticket.description,
    ``,
    `View and triage this ticket in the portal:`,
    `https://campecollealto.com/tickets`,
    ``,
    `— Campecolle Alto Community Portal`,
  ].join('\n');

  return postEmailWebhook(emails, subject, body);
}

export async function sendMeetingScheduledAlert(
  meeting: MeetingRecord
): Promise<{ sent: boolean; recipientCount: number; audience: 'staff' | 'community'; reason?: string }> {
  const allowlist = await fetchAllowlist();
  const isCommitteeOnly = meeting.meetingType === 'committee_quarterly';
  const staffRoles: UserRole[] = ['property_manager', 'administrator', 'committee'];

  const emails = isCommitteeOnly
    ? allowlist.filter((e) => e.role && staffRoles.includes(e.role)).map((e) => e.email)
    : allowlist.map((e) => e.email);

  const agendaText =
    meeting.agendaItems.length > 0
      ? `\nAgenda:\n${meeting.agendaItems.map((a, i) => `${i + 1}. ${a}`).join('\n')}`
      : '';

  const subject = `Campecolle Alto — Meeting Scheduled: ${meeting.title}`;
  const greeting = isCommitteeOnly
    ? `Hello Committee, Property Manager & HOA Administrator,`
    : `Hello Campecolle Alto Community,`;

  const body = [
    greeting,
    ``,
    `A new meeting has been scheduled:`,
    ``,
    `Meeting: ${meeting.title}`,
    `Type: ${meeting.meetingType.replace(/_/g, ' ')}`,
    `Date & Time: ${meeting.dateTime.replace('T', ' ')} CET`,
    meeting.videoLink ? `Video Link: ${meeting.videoLink}` : '',
    agendaText,
    ``,
    `View details, submit Advance Budget Questions, or register a Digital Proxy (Delega) in the portal:`,
    `https://campecollealto.com/meetings`,
    ``,
    `— Campecolle Alto Community Portal`,
  ]
    .filter(Boolean)
    .join('\n');

  const res = await postEmailWebhook(emails, subject, body);
  return { ...res, audience: isCommitteeOnly ? 'staff' : 'community' };
}

export async function sendFineIssuedAlert(
  fine: FineNotice
): Promise<{ sent: boolean; recipientCount: number; reason?: string }> {
  const allowlist = await fetchAllowlist();
  const emails = allowlist
    .filter((e) => e.unitNumber === fine.unitNumber)
    .map((e) => e.email);

  const subject = `Campecolle Alto — Official Notice for Unit ${fine.unitNumber} (€${fine.amountEur.toFixed(2)})`;
  const body = [
    `Hello Unit ${fine.unitNumber} Owner,`,
    ``,
    `An official fine or direct-cost responsibility notice has been issued for Unit ${fine.unitNumber} by ${fine.issuedByName}.`,
    ``,
    `Policy Reference: ${fine.policyArticle}`,
    `Amount Due: €${fine.amountEur.toFixed(2)}`,
    `Due Date: ${fine.dueDate}`,
    ``,
    `Details (EN):`,
    fine.descriptionEn,
    fine.descriptionIt && fine.descriptionIt !== fine.descriptionEn
      ? `\nDettagli (IT):\n${fine.descriptionIt}`
      : '',
    ``,
    `Please log in to the Campecolle Alto Portal to view photo evidence, acknowledge, or contest this notice:`,
    `https://campecollealto.com/fines`,
    ``,
    `— Campecolle Alto Community Portal`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  return postEmailWebhook(emails, subject, body);
}
