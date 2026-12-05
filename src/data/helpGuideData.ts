import { UserRole } from '../types';
import { Lang } from '../i18n';

export interface GuideWorkflow {
  id: string;
  title: string;
  summary: string;
  route: string;
  routeLabel: string;
  steps: string[];
}

export interface RoleGuide {
  role: UserRole;
  label: string;
  tagline: string;
  workflows: GuideWorkflow[];
}

export interface PermissionRow {
  feature: string;
  owner: string;
  committee: string;
  property_manager: string;
  administrator: string;
}

export interface HelpFaqItem {
  q: string;
  a: string;
}

export interface HelpGuideContent {
  pageTitle: string;
  pageSubtitle: string;
  printBtn: string;
  yourRoleBadge: string;
  permissionsTitle: string;
  permissionsSubtitle: string;
  faqTitle: string;
  roles: Record<UserRole, RoleGuide>;
  permissions: PermissionRow[];
  faq: HelpFaqItem[];
}

export const HELP_GUIDE: Record<Lang, HelpGuideContent> = {
  en: {
    pageTitle: 'Help & User Guide',
    pageSubtitle:
      'Step-by-step instructions for every role in the Campecolle Alto Community Portal.',
    printBtn: 'Print / Save PDF',
    yourRoleBadge: 'Your Role',
    permissionsTitle: 'Role Permissions Matrix',
    permissionsSubtitle: 'Quick overview of what each role can view, submit, or manage.',
    faqTitle: 'Troubleshooting & Frequently Asked Questions',
    roles: {
      owner: {
        role: 'owner',
        label: 'Unit Owner',
        tagline: 'Read policies, report common-area issues, view fines, and participate in meetings.',
        workflows: [
          {
            id: 'owner-policies',
            title: '1. Browse & Search Policy & Procedure',
            summary: 'Look up community rules, pool etiquette, and assembly procedures anytime.',
            route: '/policies',
            routeLabel: 'Open Policy & Procedure',
            steps: [
              'Open Policy & Procedure from the left menu.',
              'Use the Navigable Outline on the left to jump directly to any Document, Section, or Article.',
              'Type keywords in the top search bar (or click a Quick Topic chip like "towel", "14-day", or "CIN") to see highlighted matching clauses.',
              'Click any search result to jump straight to that clause in the full document, or click the "Ask Assistant" button in the bottom-right corner on any page.',
            ],
          },
          {
            id: 'owner-tickets',
            title: '2. Submit & Track a Neighborhood Work Ticket',
            summary: 'Report common-area maintenance issues (gates, lights, pool, driveway, grounds).',
            route: '/tickets',
            routeLabel: 'Open Work Tickets',
            steps: [
              'Go to Work Tickets and click "New Common-Area Ticket".',
              'Enter an Issue Title, Location (e.g., Front Gate or Pool Deck), and Description (the Article 26 procurement tier is automatically recommended based on your description).',
              'Optionally attach photos from your phone or computer (photos are automatically compressed).',
              'Click "Submit Ticket". The Property Manager, HOA Administrator, and Committee automatically receive an email alert, and you can follow status notes, contractor quotes, and the 14-day Committee vote countdown right on the ticket card.',
              'Use the Open / Awaiting Vote / Closed tabs and search bar to filter tickets, or click "Load Older Tickets" to browse past history.',
              'Note: Tickets are strictly for common property & shared infrastructure (Article 25). Private interior repairs are arranged independently.',
            ],
          },
          {
            id: 'owner-inspections',
            title: '3. Review Monthly Inspection Reports & Photos',
            summary: 'Check the Property Manager’s monthly walkthrough readings and photos.',
            route: '/inspections',
            routeLabel: 'Open Monthly Checklist',
            steps: [
              'Open Monthly Checklist from the left menu.',
              'Use the Year and "Issues Only" filter pills (or the Select Monthly Report dropdown on mobile) to pick any month, and click "Load Older Reports" to browse older archives.',
              'Inspect utility readings (propane %, water meter, autoclave, septic, gate, cameras) and pool chemistry during pool season.',
              'Click any attached photo thumbnail to view it full-size, or click "Export / Print PDF" to save a copy.',
            ],
          },
          {
            id: 'owner-fines',
            title: '4. View, Acknowledge, or Contest a Fine / Direct Charge',
            summary: 'Review notices issued by the HOA Administrator for your unit.',
            route: '/fines',
            routeLabel: 'Open Fines & Billing',
            steps: [
              'Go to Fines & Billing to see any fines or direct-cost notices issued to your unit (e.g., pool furniture damage).',
              'Switch EN/IT in the sidebar to read the notice in English or Italian, or click "Print EN/IT Notice".',
              'Click "Acknowledge" to confirm receipt, or click "Contest / Dispute" to record your written dispute reason for the HOA Administrator.',
              'Once your bank transfer (bonifico) is received, the HOA Administrator marks the notice as Paid.',
            ],
          },
          {
            id: 'owner-meetings',
            title: '5. Submit Advance Budget Questions & Digital Proxy (Delega)',
            summary: 'Prepare for 55-minute assemblies and delegate your vote if you cannot attend.',
            route: '/meetings',
            routeLabel: 'Open Meetings & Proxies',
            steps: [
              'Open Meetings & Proxies to view upcoming Committee check-ins and Semi-Annual Assemblies.',
              'Click "Join Video Call" when the meeting starts, or review the published agenda.',
              'Under "Advance Budget Questions", type and submit any financial questions at least 5 business days before the assembly.',
              'If you cannot attend, enter the Full Name of your proxy recipient under "Digital Proxy / Delega" and click "Register Delega". Resubmitting replaces your previous proxy for that meeting.',
            ],
          },
          {
            id: 'owner-guest',
            title: '6. Share the Public Guest Pool & House Rules',
            summary: 'Send renters and visiting guests the bilingual rules—no login required.',
            route: '/guest-rules',
            routeLabel: 'Open Guest Pool & Rules',
            steps: [
              'Share the public link https://campecollealto.com/guest-rules with guests before arrival.',
              'Guests can toggle between English and Italiano in the top-right corner.',
              'Use the "Print for Unit / Pool House" button to print a clean copy for your rental binder.',
            ],
          },
        ],
      },
      committee: {
        role: 'committee',
        label: 'Committee Member',
        tagline: 'Vote on contractor quotes within the 14-day SLA, schedule meetings, and manage user access.',
        workflows: [
          {
            id: 'committee-vote',
            title: '1. Vote on Quotes Within the 14-Day Committee SLA',
            summary: 'Keep maintenance moving by voting Approve/Reject on submitted quotes.',
            route: '/tickets',
            routeLabel: 'Open Work Tickets',
            steps: [
              'Open Work Tickets and look for tickets marked "Awaiting Committee Vote" with a blue/red 14-day SLA countdown badge.',
              'Review the attached contractor quotes (preventivi), Euro amounts, and English scope summaries.',
              'Click "Approve" or "Reject" at the bottom of the ticket. Once 2 Committee approvals are recorded, the ticket automatically moves to Approved.',
              'You can also update ticket statuses, attach quotes, or log contractor follow-ups if needed.',
            ],
          },
          {
            id: 'committee-meetings',
            title: '2. Schedule Meetings & Review Budget Q&A / Proxies',
            summary: 'Publish agendas, video links, and track registered deleghe.',
            route: '/meetings',
            routeLabel: 'Open Meetings & Proxies',
            steps: [
              'Go to Meetings & Proxies and click "Schedule Meeting".',
              'Choose the meeting type (Quarterly Committee 55-min, Semi-Annual General Assembly, or Emergency Triage), Date/Time (CET), optional video link, and Agenda Items (one per line). Quarterly Committee meetings automatically email the Committee, Property Manager & HOA Administrator; General Assemblies and Emergency meetings email the entire community.',
              'Before the meeting, review owners’ Advance Budget Questions and the list of registered Digital Proxies (Deleghe) directly on the meeting card.',
            ],
          },
          {
            id: 'committee-users',
            title: '3. Manage Units & User Allowlist',
            summary: 'Pre-authorize new co-owners, assign units, or update roles.',
            route: '/admin/users',
            routeLabel: 'Open Units & Users',
            steps: [
              'Open Units & Users from the left menu.',
              'To add or update someone, enter their Email, Full Name, Role (Owner, Committee, Property Manager, Administrator), Unit #, and optional Millesimi, then click "Save Entry".',
              'Once allowlisted, the user simply visits the portal and uses the "First-Time Setup" tab to set their password.',
            ],
          },
          {
            id: 'committee-fines',
            title: '4. Oversee Fines & Monthly Inspections',
            summary: 'Review all unit fines and Property Manager inspection reports.',
            route: '/inspections',
            routeLabel: 'Open Monthly Checklist',
            steps: [
              'In Monthly Checklist, review the Property Manager’s submitted readings, Attn/Fail flags, contractor escalations, and photos.',
              'In Fines & Billing, Committee members can view all unit notices, assist the HOA Administrator in issuing notices if required, and mark notices Paid upon confirmation.',
            ],
          },
        ],
      },
      property_manager: {
        role: 'property_manager',
        label: 'Property Manager',
        tagline: 'Submit monthly walkthrough checklists with photos, triage tickets, and upload quotes.',
        workflows: [
          {
            id: 'pm-checklist',
            title: '1. Complete the Monthly Inspection Checklist & Upload Photos',
            summary: 'File the standardized Article 25 monthly walkthrough report from phone or desktop.',
            route: '/inspections',
            routeLabel: 'Open Monthly Checklist',
            steps: [
              'Open Monthly Checklist (switch to IT in the sidebar if you prefer Italian labels) and click "New Monthly Inspection".',
              'Select the Reporting Period (Month/Year), Inspection Date, and check "Pool Season Active" between 15 April and 15 October.',
              'For each of the 12 Infrastructure items (and 6 Pool items in season), tap Pass / Attn / Fail, enter the reading (e.g., Propane %, Water m³, pH), and tap "Add Photo" to upload photos directly from your phone camera or gallery.',
              'Fill in Landscaping Notes, Contractor Escalations (2+ unanswered follow-ups), and General Summary. Click "Save Draft" to pause and continue editing over multiple visits (drafts stay hidden from owners).',
              'When complete, click "Publish & Notify Community" to make the report visible to all owners and automatically send the community email alert. Use "Export / Print PDF" to archive a copy.',
            ],
          },
          {
            id: 'pm-tickets',
            title: '2. Triage Tickets, Track Follow-Ups & Attach Quotes',
            summary: 'Manage common-area repairs and start the 14-day Committee vote clock.',
            route: '/tickets',
            routeLabel: 'Open Work Tickets',
            steps: [
              'Open Work Tickets to view newly submitted common-area issues from owners.',
              'Use the status dropdown on a ticket to update progress (Triaged → Awaiting Committee Vote → In Progress → Completed).',
              'If a contractor is unresponsive, click "+1 Follow-up" to document attempts (at 2/2, escalate to the Committee per Article 25).',
              'Click "+ Attach Quote" to enter the Vendor Name, Amount (€), and a brief English summary. Saving a quote automatically sets the status to "Awaiting Committee Vote" and starts the 14-day SLA countdown.',
            ],
          },
        ],
      },
      administrator: {
        role: 'administrator',
        label: 'HOA Administrator',
        tagline: 'Issue EN/IT fines & direct charges, mark bank transfers paid, schedule assemblies, and manage units.',
        workflows: [
          {
            id: 'admin-fines',
            title: '1. Issue Fines & Direct-Cost Responsibility Notices (EN/IT)',
            summary: 'Bill rule violations or direct pool/common-area damage to the responsible unit.',
            route: '/fines',
            routeLabel: 'Open Fines & Billing',
            steps: [
              'Open Fines & Billing (switch to IT in the sidebar if preferred) and click "Issue Fine / Direct Charge".',
              'Select the Unit (1A–House 6), Category (e.g., Pool Furniture / Direct Cost), Amount (€), Due Date, and Policy Article.',
              'Enter the notice details in English and Italian, attach photo evidence if available, and click "Issue Official Notice" — the fined unit’s owner(s) automatically receive an email notification.',
              'Monitor whether the owner has Acknowledged or Contested the notice. Click "Print EN/IT Notice" for formal record-keeping.',
              'When payment arrives via bank transfer (bonifico), click "Mark Paid (Bonifico Received)" to close the ledger item.',
            ],
          },
          {
            id: 'admin-meetings',
            title: '2. Schedule General Assemblies & Review Deleghe',
            summary: 'Publish assembly agendas, collect Advance Budget Questions, and verify proxies.',
            route: '/meetings',
            routeLabel: 'Open Meetings & Proxies',
            steps: [
              'Open Meetings & Proxies and click "Schedule Meeting" to post Semi-Annual General Assemblies or Committee sessions.',
              'Review owners’ Advance Budget Questions submitted 5 business days prior to prepare consolidated Q&A.',
              'Check the Digital Proxy / Delega list on the meeting card to verify unit representation under Article 67 Disp. Att. c.c.',
            ],
          },
          {
            id: 'admin-users',
            title: '3. Manage Owner Allowlist & Monthly Archives',
            summary: 'Keep unit ownership records current and export monthly inspection PDFs.',
            route: '/admin/users',
            routeLabel: 'Open Units & Users',
            steps: [
              'In Units & Users, add or remove owner emails whenever a unit changes hands or a co-owner needs access.',
              'In Monthly Checklist, view the Property Manager’s monthly reports and click "Export / Print PDF" to archive copies.',
            ],
          },
        ],
      },
    },
    permissions: [
      {
        feature: 'Policy & Procedure + Assistant',
        owner: 'Read & Search',
        committee: 'Read & Search',
        property_manager: 'Read & Search',
        administrator: 'Read & Search',
      },
      {
        feature: 'Monthly Checklist & Photos',
        owner: 'View & Print PDF',
        committee: 'View, Create & Print',
        property_manager: 'Create, Upload & Print',
        administrator: 'View, Create & Print',
      },
      {
        feature: 'Work Tickets & Quotes',
        owner: 'Submit & Track',
        committee: 'Submit, Manage & Vote',
        property_manager: 'Triage, Follow-Up & Quotes',
        administrator: 'Submit & Manage',
      },
      {
        feature: '14-Day SLA Quote Voting',
        owner: 'View Tally',
        committee: 'Approve / Reject',
        property_manager: 'View Tally',
        administrator: 'View Tally',
      },
      {
        feature: 'Fines & Direct Charges',
        owner: 'View Own, Ack / Contest',
        committee: 'View All, Issue & Mark Paid',
        property_manager: 'View All',
        administrator: 'View All, Issue & Mark Paid',
      },
      {
        feature: 'Meetings, Budget Q&A & Delega',
        owner: 'Ask Q&A & Submit Delega',
        committee: 'Schedule, Q&A & Delega',
        property_manager: 'View & Q&A',
        administrator: 'Schedule & Review Deleghe',
      },
      {
        feature: 'Units & User Allowlist',
        owner: '—',
        committee: 'Full Management',
        property_manager: '—',
        administrator: 'Full Management',
      },
    ],
    faq: [
      {
        q: 'How do I log in for the very first time?',
        a: 'On the Login page, switch to the "First-Time Setup" tab, enter your Full Name, your pre-authorized email address, and choose a password (at least 6 characters). On all future visits, use the regular "Sign In" tab.',
      },
      {
        q: 'I get "email not on allowlist" when signing up. What should I do?',
        a: 'Only pre-authorized Campecolle Alto owners and staff can create accounts. Ask a Committee member or the HOA Administrator to add your email in the "Units & Users" page, then try First-Time Setup again.',
      },
      {
        q: 'Do photo uploads work from my phone?',
        a: 'Yes! When you tap "Add Photo" or "Attach Photos" on your phone, you can take a picture directly or choose from your photo library. Photos are automatically compressed so they upload quickly and stay 100% free.',
      },
      {
        q: 'Can I submit a Work Ticket for repairs inside my private apartment?',
        a: 'No. Under Article 25, portal work tickets and the Property Manager’s contract cover common property and shared infrastructure only. Private interior repairs or private gardens are arranged directly with your service provider.',
      },
      {
        q: 'When does the portal send automatic email notifications?',
        a: 'When enabled under Units & Users → Community Email Alerts: (1) Publishing a Monthly Checklist emails all owners; (2) Submitting a Work Ticket emails the Property Manager, HOA Administrator & Committee; (3) Committee Meetings email the Committee, Property Manager & HOA Administrator, while General Assemblies and Emergency Meetings email the whole community; (4) Issuing a Fine or Direct Charge emails the owner(s) of that unit.',
      },
      {
        q: 'Do my rental guests need an account to see the pool rules?',
        a: 'No! Share https://campecollealto.com/guest-rules with them. It is completely public, works in English and Italian, and can be printed for your unit.',
      },
    ],
  },
  it: {
    pageTitle: 'Guida Utente & Aiuto',
    pageSubtitle:
      'Istruzioni passo-passo per ogni ruolo nel Portale Condominiale di Campecolle Alto.',
    printBtn: 'Stampa / Salva PDF',
    yourRoleBadge: 'Il Tuo Ruolo',
    permissionsTitle: 'Matrice dei Permessi per Ruolo',
    permissionsSubtitle: 'Panoramica rapida di cosa può visualizzare o gestire ciascun ruolo.',
    faqTitle: 'Risoluzione Problemi & Domande Frequenti',
    roles: {
      owner: {
        role: 'owner',
        label: 'Proprietario',
        tagline: 'Consulta i regolamenti, segnala guasti nelle parti comuni, gestisci avvisi e assemblee.',
        workflows: [
          {
            id: 'owner-policies',
            title: '1. Consulta e Cerca nei Regolamenti e Procedure',
            summary: 'Trova rapidamente articoli del regolamento, regole piscina e procedure assembleari.',
            route: '/policies',
            routeLabel: 'Apri Regolamenti e Procedure',
            steps: [
              'Apri "Regolamenti e Procedure" dal menu laterale.',
              'Usa l’Indice Navigabile a sinistra per saltare direttamente a qualsiasi Documento, Sezione o Articolo.',
              'Digita una parola nella barra di ricerca in alto (oppure clicca un argomento rapido) per vedere le clausole evidenziate.',
              'Clicca il pulsante "Assistente" in basso a destra in qualsiasi pagina per fare una domanda rapida.',
            ],
          },
          {
            id: 'owner-tickets',
            title: '2. Apri e Segui un Ticket di Manutenzione',
            summary: 'Segnala problemi nelle parti comuni (cancello, luci, piscina, viale, terreno).',
            route: '/tickets',
            routeLabel: 'Apri Ticket Manutenzione',
            steps: [
              'Vai su "Ticket Manutenzione" e clicca "New Common-Area Ticket".',
              'Inserisci Titolo, Posizione (es. Cancello Principale o Piscina) e descrizione (la fascia di spesa Articolo 26 viene consigliata automaticamente).',
              'Allega eventuali foto dal telefono o computer (vengono compresse automaticamente).',
              'Invia il ticket: il Gestore Proprietà, l’Amministratore e il Comitato ricevono subito un avviso email, e potrai seguire preventivi e voto entro 14 giorni.',
              'Nota: I ticket riguardano esclusivamente le parti comuni (Articolo 25), non gli interventi privati.',
            ],
          },
          {
            id: 'owner-inspections',
            title: '3. Visualizza la Checklist Mensile e le Foto',
            summary: 'Controlla letture utenze, stato piscina e foto del sopralluogo mensile.',
            route: '/inspections',
            routeLabel: 'Apri Checklist Mensile',
            steps: [
              'Apri "Checklist Mensile" dal menu laterale.',
              'Seleziona un mese passato sulla sinistra per vedere letture (GPL %, contatore acqua, autoclave, fossa settica, cancello, telecamere) e chimica piscina.',
              'Clicca sulle miniature foto per ingrandirle oppure clicca "Esporta / Stampa PDF".',
            ],
          },
          {
            id: 'owner-fines',
            title: '4. Visualizza, Conferma o Contesta Sanzioni / Addebiti',
            summary: 'Consulta eventuali avvisi emessi dall’Amministratore Condominiale per la tua unità.',
            route: '/fines',
            routeLabel: 'Apri Sanzioni & Addebiti',
            steps: [
              'Apri "Sanzioni & Addebiti" per vedere gli avvisi associati alla tua unità.',
              'Usa il selettore EN/IT nel menu per leggere l’avviso in italiano o inglese, oppure clicca "Stampa Avviso EN/IT".',
              'Clicca "Prendi Visione" per confermare oppure "Contesta" per inviare una motivazione scritta all’Amministratore Condominiale.',
              'Una volta ricevuto il bonifico, l’Amministratore Condominiale segnerà la voce come Pagata.',
            ],
          },
          {
            id: 'owner-meetings',
            title: '5. Domande Anticipate sul Bilancio e Delega Digitale',
            summary: 'Partecipa alle assemblee da 55 minuti o registra una delega online.',
            route: '/meetings',
            routeLabel: 'Apri Assemblee & Deleghe',
            steps: [
              'Apri "Assemblee & Deleghe" per consultare date, ordine del giorno e link video.',
              'Invia eventuali domande scritte sul bilancio almeno 5 giorni lavorativi prima della riunione.',
              'Se non puoi partecipare, inserisci il nome completo del delegato nella sezione "Digital Proxy / Delega" e clicca "Register Delega".',
            ],
          },
          {
            id: 'owner-guest',
            title: '6. Condividi le Regole Piscina con gli Ospiti',
            summary: 'Link pubblico bilingue senza password per ospiti e affittuari.',
            route: '/guest-rules',
            routeLabel: 'Apri Regole Piscina Ospiti',
            steps: [
              'Invia agli ospiti il link pubblico https://campecollealto.com/guest-rules prima dell’arrivo.',
              'Gli ospiti possono scegliere tra Italiano e English in alto a destra e consultare i numeri di emergenza (118/112) e la regola dell’asciugamano.',
            ],
          },
        ],
      },
      committee: {
        role: 'committee',
        label: 'Membro Comitato',
        tagline: 'Vota i preventivi entro lo SLA di 14 giorni, programma riunioni e gestisci gli accessi.',
        workflows: [
          {
            id: 'committee-vote',
            title: '1. Vota i Preventivi entro lo SLA di 14 Giorni',
            summary: 'Approva o respingi i preventivi allegati ai ticket di manutenzione.',
            route: '/tickets',
            routeLabel: 'Apri Ticket Manutenzione',
            steps: [
              'Apri "Ticket Manutenzione" e controlla i ticket in attesa di voto con il conto alla rovescia dei 14 giorni.',
              'Verifica i preventivi allegati, gli importi in Euro e il riepilogo in inglese.',
              'Clicca "Approve" o "Reject". Con 2 approvazioni del Comitato il ticket passa automaticamente ad Approvato.',
            ],
          },
          {
            id: 'committee-meetings',
            title: '2. Pianifica Riunioni e Controlla Deleghe',
            summary: 'Pubblica ordini del giorno, link video e raccogli domande sul bilancio.',
            route: '/meetings',
            routeLabel: 'Apri Assemblee & Deleghe',
            steps: [
              'Vai su "Assemblee & Deleghe" e clicca "Schedule Meeting".',
              'Inserisci tipo di riunione, data/ora (CET), link video opzionale e punti all’ordine del giorno.',
              'Prima della riunione consulta le domande sul bilancio e le deleghe registrate.',
            ],
          },
          {
            id: 'committee-users',
            title: '3. Gestisci Unità e Lista Utenti Autorizzati',
            summary: 'Autorizza nuovi proprietari o aggiorna ruoli e unità.',
            route: '/admin/users',
            routeLabel: 'Apri Unità & Utenti',
            steps: [
              'Apri "Unità & Utenti" dal menu laterale.',
              'Inserisci Email, Nome Completo, Ruolo, Unità e Millesimi opzionali, poi clicca "Save Entry".',
              'L’utente potrà attivare l’account dalla scheda "First-Time Setup" nella schermata di accesso.',
            ],
          },
        ],
      },
      property_manager: {
        role: 'property_manager',
        label: 'Gestore Proprietà',
        tagline: 'Compila la checklist mensile con foto, gestisci i ticket e allega i preventivi.',
        workflows: [
          {
            id: 'pm-checklist',
            title: '1. Compila la Checklist Mensile e Carica le Foto',
            summary: 'Registra il sopralluogo mensile (Articolo 25) direttamente da smartphone o PC.',
            route: '/inspections',
            routeLabel: 'Apri Checklist Mensile',
            steps: [
              'Apri "Checklist Mensile" e clicca "Nuova Ispezione Mensile".',
              'Imposta il mese di riferimento, la data e spunta "Pool Season Active" tra il 15 Aprile e il 15 Ottobre.',
              'Per ciascuna delle 12 voci Infrastrutture (e 6 voci Piscina in stagione), seleziona OK / Attenzione / Guasto, inserisci la lettura (es. GPL %, m³, pH) e tocca "Allega Foto" per caricare foto dal telefono.',
              'Compila le note di giardinaggio, eventuali fornitori non rispondenti e riepilogo. Clicca "Save Draft" per salvare una bozza modificabile su più visite (le bozze restano nascoste ai proprietari).',
              'Quando il rapporto è completo, clicca "Publish & Notify Community" per renderlo visibile a tutti i proprietari e inviare automaticamente l’avviso email. Usa "Esporta / Stampa PDF" per l’archivio Google Drive.',
            ],
          },
          {
            id: 'pm-tickets',
            title: '2. Gestisci i Ticket, Solleciti e Preventivi',
            summary: 'Aggiorna lo stato dei lavori e avvia il voto del Comitato (SLA 14 giorni).',
            route: '/tickets',
            routeLabel: 'Apri Ticket Manutenzione',
            steps: [
              'Apri "Ticket Manutenzione" per vedere le segnalazioni delle parti comuni.',
              'Aggiorna lo stato del ticket dal menu a tendina (Triaged → Awaiting Committee Vote → In Progress → Completed).',
              'Se un fornitore non risponde, clicca "+1 Follow-up" per documentare i solleciti (dopo 2 tentativi segnala al Comitato).',
              'Clicca "+ Attach Quote" per inserire Fornitore, Importo (€) e breve riepilogo in inglese: si avvierà automaticamente il conto alla rovescia di 14 giorni per il voto del Comitato.',
            ],
          },
        ],
      },
      administrator: {
        role: 'administrator',
        label: 'Amministratore Condominiale',
        tagline: 'Emetti sanzioni e addebiti EN/IT, registra bonifici pagati, convoca assemblee e gestisci utenti.',
        workflows: [
          {
            id: 'admin-fines',
            title: '1. Emetti Sanzioni e Addebiti Diretti (EN/IT)',
            summary: 'Addebita danni ai beni comuni o violazioni del regolamento all’unità responsabile.',
            route: '/fines',
            routeLabel: 'Apri Sanzioni & Addebiti',
            steps: [
              'Apri "Sanzioni & Addebiti" e clicca "Emetti Sanzione / Addebito".',
              'Seleziona l’Unità (1A–House 6), la Categoria, l’Importo (€), la Scadenza e l’Articolo del Regolamento.',
              'Inserisci la descrizione in inglese e in italiano, allega eventuali foto e clicca "Issue Official Notice": il proprietario dell’unità riceverà automaticamente una notifica email.',
              'Usa "Stampa Avviso EN/IT" per archiviare o inviare l’avviso formale.',
              'Quando il bonifico viene accreditato, clicca "Segna Pagato (Bonifico Ricevuto)".',
            ],
          },
          {
            id: 'admin-meetings',
            title: '2. Convoca Assemblee e Verifica Deleghe',
            summary: 'Pubblica ordini del giorno, domande anticipate sul bilancio e deleghe.',
            route: '/meetings',
            routeLabel: 'Apri Assemblee & Deleghe',
            steps: [
              'Apri "Assemblee & Deleghe" e clicca "Schedule Meeting" per inserire assemblee ordinarie o straordinarie.',
              'Consulta le domande anticipate sul bilancio e verifica le deleghe digitali registrate ai sensi dell’Art. 67 Disp. Att. c.c.',
            ],
          },
          {
            id: 'admin-users',
            title: '3. Gestisci Anagrafica Utenti e Report Mensili',
            summary: 'Aggiorna le email autorizzate e scarica i PDF dei sopralluoghi.',
            route: '/admin/users',
            routeLabel: 'Apri Unità & Utenti',
            steps: [
              'In "Unità & Utenti" aggiungi o aggiorna le email dei proprietari e dei collaboratori.',
              'In "Checklist Mensile" consulta i rapporti del Gestore Proprietà e usa "Esporta / Stampa PDF" per l’archivio.',
            ],
          },
        ],
      },
    },
    permissions: [
      {
        feature: 'Regolamenti e Procedure + Assistente',
        owner: 'Lettura e Ricerca',
        committee: 'Lettura e Ricerca',
        property_manager: 'Lettura e Ricerca',
        administrator: 'Lettura e Ricerca',
      },
      {
        feature: 'Checklist Mensile & Foto',
        owner: 'Visualizza & PDF',
        committee: 'Visualizza, Crea & PDF',
        property_manager: 'Crea, Foto & PDF',
        administrator: 'Visualizza, Crea & PDF',
      },
      {
        feature: 'Ticket Manutenzione & Preventivi',
        owner: 'Invia & Segui',
        committee: 'Gestisci & Vota',
        property_manager: 'Gestisci, Solleciti & Preventivi',
        administrator: 'Invia & Gestisci',
      },
      {
        feature: 'Voto Preventivi (SLA 14 gg)',
        owner: 'Visualizza Esito',
        committee: 'Approva / Respingi',
        property_manager: 'Visualizza Esito',
        administrator: 'Visualizza Esito',
      },
      {
        feature: 'Sanzioni & Addebiti Diretti',
        owner: 'Propria Unità (Conferma/Contesta)',
        committee: 'Tutte, Emetti & Pagato',
        property_manager: 'Visualizza Tutte',
        administrator: 'Tutte, Emetti & Pagato',
      },
      {
        feature: 'Assemblee, Q&A Bilancio & Deleghe',
        owner: 'Domande & Invia Delega',
        committee: 'Pianifica, Q&A & Delega',
        property_manager: 'Visualizza & Q&A',
        administrator: 'Pianifica & Verifica Deleghe',
      },
      {
        feature: 'Unità & Lista Utenti',
        owner: '—',
        committee: 'Gestione Completa',
        property_manager: '—',
        administrator: 'Gestione Completa',
      },
    ],
    faq: [
      {
        q: 'Come faccio ad accedere la prima volta?',
        a: 'Nella pagina di accesso clicca su "First-Time Setup", inserisci Nome Completo, la tua email autorizzata e scegli una password (almeno 6 caratteri). Dal secondo accesso in poi usa "Sign In".',
      },
      {
        q: 'Le foto si possono caricare direttamente dallo smartphone?',
        a: 'Sì! Toccando "Allega Foto" dal telefono puoi scattare una foto o sceglierla dalla galleria. Le immagini vengono compresse automaticamente per un caricamento rapido e gratuito.',
      },
      {
        q: 'Quando il portale invia notifiche email automatiche?',
        a: 'Quando abilitate in Unità & Utenti: (1) Pubblicazione Checklist Mensile → tutti i proprietari; (2) Nuovo Ticket → Gestore Proprietà, Amministratore e Comitato; (3) Riunioni Comitato → Comitato, Gestore e Amministratore, mentre Assemblee Generali e di Emergenza → tutta la comunità; (4) Nuova Sanzione/Addebito → proprietario dell’unità interessata.',
      },
      {
        q: 'Gli ospiti in affitto devono registrarsi per leggere le regole della piscina?',
        a: 'No! Condividi il link pubblico https://campecollealto.com/guest-rules — è accessibile senza login, in italiano e inglese, e pronto per la stampa.',
      },
    ],
  },
};
