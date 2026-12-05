# Campecolle Alto — Community Portal

A modern, bilingual (EN/IT) community governance and property management web app for **Campecolle Alto Condominio** (Località Molino Vitelli, Umbertide (PG), Umbria, Italy).

- **Live Portal:** https://campecollealto.com
- **Public Guest Pool & House Rules (EN/IT, no login):** https://campecollealto.com/guest-rules

---

## Features

1. **Policy & Procedure Wiki + Floating Assistant**
   - Unified, navigable hierarchical outline covering *Rules & Regulations*, *Pool Etiquette & Safety Policy*, *Committee Meeting Procedures & Agendas*, and *Neighborhood Assembly Procedures & Debate*.
   - Instant keyword search with highlighted matches, quick topic chips, and a 100% free in-browser **Policy & Help Assistant** popup available on every page.
2. **Monthly Property Manager Checklist (Drafts, Photos, Filters & Email Alerts)**
   - Standardized Article 25 inspection checklist covering 12 Infrastructure & Utility items + 6 seasonal Pool items (15 Apr – 15 Oct).
   - **Save Draft & Edit** across multiple weekly visits (drafts remain hidden from unit owners until published).
   - **Publish & Notify Community** makes the report visible to all owners and automatically sends a BCC email alert via a free Google Apps Script webhook.
   - Year & status filters, mobile report selector dropdown, and paginated loading (`limit(12)` + **Load Older Reports**) for 100+ report scale.
   - Client-side photo compression (`<canvas>`) stored directly in Firestore + one-click Print/PDF export for the shared Google Drive archive.
3. **Neighborhood Work Tickets & 14-Day Committee SLA**
   - Owners submit common-area maintenance tickets with photos; the portal automatically recommends the Article 26 procurement tier (`Minor`, `Standard`, `Major`, `Emergency`) from the description and emails the **Property Manager, HOA Administrator, and Committee**.
   - Property Manager triages issues, adjusts the tier if needed, logs contractor follow-ups (2-attempt escalation rule), and attaches contractor quotes (*preventivi*).
   - Automatic **14-day Committee SLA** countdown, in-app Committee Approve/Reject voting, status tabs (`Open`, `Awaiting Vote`, `Closed`), search, and pagination.
4. **Fines & Direct-Cost Responsibility Ledger**
   - HOA Administrator and Committee can issue EN/IT notices by Unit (`1A`–`House 6`), Policy Article, Euro amount, due date, and photo evidence—automatically emailing the owner(s) of the fined unit.
   - Owners can acknowledge or contest notices; HOA Administrator marks notices **Paid** upon bank transfer (*bonifico*). Includes status/unit filters and pagination.
5. **Meetings, Advance Budget Q&A & Digital Proxies (*Delega*)**
   - Schedule 55-minute Quarterly Committee sessions (auto-emails Committee, Property Manager & HOA Administrator) and Semi-Annual Hybrid Assemblies or Emergency meetings (auto-emails the entire community) with agendas and video links.
   - Owners submit written Advance Budget Questions (5 business days prior) and register digital proxies (*delega*) pursuant to Article 67 Disp. Att. c.c. Includes `Upcoming` / `Past` and Year filters + pagination.
6. **Role-Based Help & User Guide (EN/IT)**
   - Step-by-step instructions tailored to each role (`Unit Owner`, `Committee Member`, `Property Manager`, `Administrator`), Role Permissions Matrix, Troubleshooting FAQ, and Login First-Time Setup help.

---

## Tech Stack (100% Free Firebase Spark Tier)

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4 (*Olive Grove & Terracotta* Umbrian theme with *Cormorant Garamond* + *Plus Jakarta Sans*)
- **Backend:** Firebase Authentication (Email/Password + Firestore allowlist), Cloud Firestore, Firebase Hosting
- **Photos:** Client-side HTML5 Canvas JPEG compression stored directly in Firestore (no Firebase Storage / Blaze plan required)
- **Email Alerts:** Free Google Apps Script Web App webhook ([`scripts/google-apps-script-email.gs`](scripts/google-apps-script-email.gs))

---

## Local Development & Deployment

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Type-check and build for production
npm run build

# Deploy Hosting and Firestore rules to Firebase
firebase deploy --only hosting,firestore:rules --project campecolle-alto
```

### Setting Up Free Email Alerts
1. Open [Google Apps Script](https://script.google.com) and paste the contents of `scripts/google-apps-script-email.gs` into `Code.gs`.
2. Deploy as a **Web app** (`Execute as: Me`, `Who has access: Anyone`) and copy the `/exec` URL.
3. In the portal, go to **Units & Users → Community Email Alerts**, paste the URL, and click **Save Webhook**.
