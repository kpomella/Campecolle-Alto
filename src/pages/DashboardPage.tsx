import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileWarning,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { FineNotice, MaintenanceTicket, MeetingRecord, MonthlyInspection } from '../types';

export const DashboardPage: React.FC = () => {
  const { profile, t } = useAuth();
  const [openTickets, setOpenTickets] = useState(0);
  const [slaTickets, setSlaTickets] = useState(0);
  const [latestInspection, setLatestInspection] = useState<MonthlyInspection | null>(null);
  const [unpaidFines, setUnpaidFines] = useState(0);
  const [nextMeeting, setNextMeeting] = useState<MeetingRecord | null>(null);

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const canViewAllFines =
          profile?.role === 'administrator' ||
          profile?.role === 'committee' ||
          profile?.role === 'property_manager';

        const finesPromise = canViewAllFines
          ? getDocs(collection(db, 'fines'))
          : profile?.unitNumber
          ? getDocs(query(collection(db, 'fines'), where('unitNumber', '==', profile.unitNumber)))
          : Promise.resolve(null);

        const [tkSnap, insSnap, fnSnap, mtSnap] = await Promise.all([
          getDocs(collection(db, 'tickets')),
          getDocs(query(collection(db, 'inspections'), orderBy('inspectionDate', 'desc'), limit(1))),
          finesPromise,
          getDocs(query(collection(db, 'meetings'), orderBy('dateTime', 'desc'), limit(1))),
        ]);

        const tks = tkSnap.docs.map((d) => d.data() as MaintenanceTicket);
        setOpenTickets(tks.filter((x) => x.status !== 'completed' && x.status !== 'rejected').length);
        setSlaTickets(tks.filter((x) => x.status === 'awaiting_committee_vote').length);

        if (!insSnap.empty) {
          setLatestInspection({ id: insSnap.docs[0].id, ...insSnap.docs[0].data() } as MonthlyInspection);
        }

        const fns = fnSnap ? fnSnap.docs.map((d) => d.data() as FineNotice) : [];
        setUnpaidFines(fns.filter((x) => x.status !== 'paid').length);

        if (!mtSnap.empty) {
          setNextMeeting({ id: mtSnap.docs[0].id, ...mtSnap.docs[0].data() } as MeetingRecord);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
      }
    };
    loadSummary();
  }, [profile]);

  const cards = [
    {
      to: '/policies',
      title: t.nav.policies,
      desc: 'Navigable Policy & Procedure outline, search & Q&A assistant',
      stat: 'Wiki + Q&A',
      icon: BookOpen,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      to: '/inspections',
      title: t.nav.inspections,
      desc: latestInspection
        ? `Latest: ${latestInspection.reportingPeriod} (${latestInspection.inspectionDate})`
        : 'Monthly walkthrough readings, pool chemistry & photos',
      stat: latestInspection ? latestInspection.reportingPeriod : 'Ready',
      icon: ClipboardCheck,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      to: '/tickets',
      title: t.nav.tickets,
      desc: `${slaTickets} awaiting 14-day Committee vote`,
      stat: `${openTickets} Open`,
      icon: Wrench,
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      to: '/fines',
      title: t.nav.fines,
      desc: 'HOA Administrator direct-cost & rule enforcement ledger',
      stat: `${unpaidFines} Active`,
      icon: FileWarning,
      color: 'bg-red-50 text-red-700 border-red-200',
    },
    {
      to: '/meetings',
      title: t.nav.meetings,
      desc: nextMeeting ? `Latest: ${nextMeeting.title}` : 'Agendas, Budget Q&A & Digital Delega',
      stat: '55-Min Format',
      icon: CalendarDays,
      color: 'bg-stone-100 text-stone-700 border-stone-200',
    },
    {
      to: '/guest-rules',
      title: t.nav.guestRules,
      desc: 'Public QR-friendly EN/IT Pool Etiquette & 118/112 Safety Guide',
      stat: 'EN / IT',
      icon: Sparkles,
      color: 'bg-amber-50 text-amber-800 border-amber-200',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-stone-900 via-stone-800 to-[#354634] text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-amber-400/20">
        <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
          Campecolle Alto Condominio · Umbertide, Umbria
        </div>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold mt-1">
          Welcome, {profile?.displayName}
        </h1>
        <p className="text-sm text-stone-200/90 mt-1">
          {profile?.unitNumber ? `Unit ${profile.unitNumber} · ` : ''}
          {profile ? t.roles[profile.role] : ''} · Località Molino Vitelli, Umbertide (PG)
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-amber-400 hover:shadow-sm transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className={`p-2.5 rounded-xl border ${card.color}`}>
                  <Icon size={20} />
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-stone-100 text-stone-800">
                  {card.stat}
                </span>
              </div>
              <div>
                <h2 className="font-serif-display font-bold text-lg text-stone-900">
                  {card.title}
                </h2>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">{card.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
