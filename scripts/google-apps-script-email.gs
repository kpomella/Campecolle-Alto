/**
 * Campecolle Alto — Free Community Email Alert Webhook (Google Apps Script)
 *
 * Setup:
 * 1. Open your Google Apps Script project at https://script.google.com
 * 2. Paste this code into Code.gs and click Save.
 * 3. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 4. Authorize Gmail permissions when prompted, then copy the Web App URL (ends in /exec).
 * 5. Paste the URL into Campecolle Alto Portal -> Units & Users -> Community Email Alerts.
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var bccList = Array.isArray(payload.bcc) ? payload.bcc.filter(Boolean) : [];
    var subject = payload.subject || 'Campecolle Alto Community Update';
    var body = payload.body || '';

    if (bccList.length === 0) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'No recipients provided' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // Send a single email with all community members in BCC
    MailApp.sendEmail({
      to: Session.getActiveUser().getEmail(),
      bcc: bccList.join(','),
      subject: subject,
      body: body,
      name: 'Campecolle Alto Portal',
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, count: bccList.length })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
