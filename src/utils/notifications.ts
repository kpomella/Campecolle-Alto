import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { MonthlyInspection } from '../types';

export interface NotificationSettings {
  webhookUrl: string;
  enabled: boolean;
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

export async function sendInspectionPublishedAlert(
  report: MonthlyInspection
): Promise<{ sent: boolean; recipientCount: number; reason?: string }> {
  const settings = await getNotificationSettings();
  if (!settings.enabled || !settings.webhookUrl) {
    return {
      sent: false,
      recipientCount: 0,
      reason: 'Email webhook is not configured yet in Units & Users.',
    };
  }

  const allowSnap = await getDocs(collection(db, 'allowlist'));
  const emails = allowSnap.docs
    .map((d) => d.id.trim())
    .filter((em) => em.includes('@'));

  if (emails.length === 0) {
    return { sent: false, recipientCount: 0, reason: 'No allowlisted emails found.' };
  }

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
    `https://campecolle-alto.web.app/inspections`,
    ``,
    `— Campecolle Alto Community Portal`,
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  // Use text/plain + no-cors so Google Apps Script Web App accepts browser POSTs cleanly
  await fetch(settings.webhookUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      bcc: emails,
      subject,
      body,
    }),
  });

  return { sent: true, recipientCount: emails.length };
}
