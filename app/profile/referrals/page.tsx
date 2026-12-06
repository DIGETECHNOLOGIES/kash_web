'use client';

import React, { useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import {
    Users,
    Share2,
    Gift,
    Copy,
    CheckCircle2,
    ChevronLeft,
    Smartphone,
    Trophy,
    History,
    DollarSign,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { referralApi } from '@/services/api/referralApi';

function formatXaf(value: string | number | undefined | null): string {
    const num = typeof value === 'number' ? value : Number(value ?? 0);
    if (!Number.isFinite(num)) return '0 XAF';
    return `${num.toLocaleString()} XAF`;
}

function safeDateLabel(dateValue: string | undefined): string {
    if (!dateValue) return '—';
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return '—';
    return parsed.toLocaleDateString();
}

export default function ReferralsPage() {
    const router = useRouter();
    const { user, isAuthenticated } = useAuthStore();

    React.useEffect(() => {
        if (!isAuthenticated) {
            router.replace('/login');
            return;
        }
        if (user && !user.is_ambassador) {
            router.replace('/profile');
        }
    }, [isAuthenticated, user, router]);

    const { data, isLoading } = useQuery({
        queryKey: ['ambassador', 'referrals'],
        queryFn: () => referralApi.getAmbassadorDashboard(),
        enabled: Boolean(isAuthenticated && user?.is_ambassador),
    });

    const stats = data?.stats;
    const referralsList = data?.referrals ?? [];

    const referralCode = stats?.referralCode || user?.ambassador_code || '';
    const totalReferrals = stats?.totalReferrals ?? 0;
    const totalEarnings = stats?.totalEarnings ?? '0';
    const commissionRate = stats?.commissionRate ?? 30;

    const referralLink = useMemo(() => {
        if (typeof window === 'undefined') return '';
        if (!referralCode) return '';
        return `${window.location.origin}/ref/${encodeURIComponent(referralCode)}`;
    }, [referralCode]);

    if (!isAuthenticated || !user?.is_ambassador) {
        return null;
    }

    const copyCodeToClipboard = async () => {
        if (!referralCode) return;
        try {
            await navigator.clipboard.writeText(referralCode);
            toast.success(`Ambassador code ${referralCode} copied!`);
        } catch {
            toast.error('Failed to copy ambassador code');
        }
    };

    const handleShare = async () => {
        if (!referralCode) return;
        const shareText = `Join KASH Marketplace using my Ambassador referral code: ${referralCode}${referralLink ? `\nSign up here: ${referralLink}` : ''}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Join KASH Marketplace',
                    text: shareText,
                    url: referralLink || undefined,
                });
            } catch {
                // ignore cancellations
            }
            return;
        }

        try {
            await navigator.clipboard.writeText(shareText);
            toast.success('Invitation details copied!');
        } catch {
            toast.error('Failed to copy invitation details');
        }
    };

    return (
        <MainLayout>
            <div className="max-w-4xl mx-auto pb-20">
                <button
                    onClick={() => router.back()}
                    className="mb-8 flex items-center gap-2 text-sm font-black uppercase tracking-widest text-text-secondary hover:text-primary transition-colors"
                >
                    <ChevronLeft size={20} /> Back
                </button>

                <header className="mb-12">
                    <h1 className="text-4xl font-black italic tracking-tighter uppercase mb-2 text-text">
                        Ambassador{' '}
                        <span className="text-primary underline decoration-primary/30">Dashboard</span>
                    </h1>
                    <p className="text-text-secondary">
                        Share your unique KA code during signup and earn {commissionRate}% automatically whenever your referrals subscribe to any buyer or seller plan.
                    </p>
                </header>

                <section className="mb-12 p-10 sm:p-12 rounded-[3rem] bg-secondary text-white relative overflow-hidden flex flex-col items-center text-center shadow-2xl">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-primary rounded-full blur-[150px] opacity-20 translate-x-1/3 -translate-y-1/3" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-info rounded-full blur-[120px] opacity-10 -translate-x-1/3 translate-y-1/3" />

                    <div className="relative z-10 w-full max-w-sm">
                        <div className="h-24 w-24 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-primary mx-auto mb-8 shadow-2xl">
                            <Gift size={48} />
                        </div>
                        <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-4">
                            Share &amp; Earn {commissionRate}%
                        </h2>
                        <p className="text-slate-300 font-medium mb-10 text-sm">
                            Earn {commissionRate}% automatically in your KASH Wallet on every paid Buyer or Seller plan subscribed by people you refer.
                        </p>

                        <div className="space-y-4">
                            <div className="bg-white/10 border border-white/15 rounded-2xl p-6 backdrop-blur-sm">
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 mb-2 block italic">
                                    Your Ambassador Code
                                </span>
                                <div className="flex items-center justify-between gap-4">
                                    <span className="text-3xl font-black tracking-widest font-mono">
                                        {isLoading ? '—' : (referralCode || '—')}
                                    </span>
                                    <button
                                        onClick={copyCodeToClipboard}
                                        className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer"
                                        disabled={!referralCode}
                                        title="Copy ambassador code"
                                    >
                                        <Copy size={18} />
                                    </button>
                                </div>
                            </div>
                            <Button
                                onClick={handleShare}
                                size="lg"
                                className="w-full h-14 rounded-2xl font-black uppercase italic shadow-xl shadow-primary/20"
                                disabled={!referralCode}
                            >
                                Share Ambassador Code <Share2 className="ml-2 h-5 w-5" />
                            </Button>
                        </div>
                    </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    {[
                        {
                            label: 'Total Referrals',
                            value: isLoading ? '—' : String(totalReferrals),
                            icon: Users,
                            color: 'text-primary',
                            bg: 'bg-primary/10',
                        },
                        {
                            label: 'Total Earnings',
                            value: isLoading ? '—' : formatXaf(totalEarnings),
                            icon: DollarSign,
                            color: 'text-success',
                            bg: 'bg-success/10',
                        },
                        {
                            label: 'Plan Commission',
                            value: `${commissionRate}%`,
                            icon: Trophy,
                            color: 'text-warning',
                            bg: 'bg-warning/10',
                        },
                    ].map((stat, i) => (
                        <Card
                            key={i}
                            className="p-8 rounded-[2.5rem] flex flex-col items-center text-center border border-border shadow-sm hover:shadow-xl transition-all group"
                        >
                            <div
                                className={`h-16 w-16 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center mb-6 shadow-inner`}
                            >
                                <stat.icon size={32} />
                            </div>
                            <span className="text-2xl font-black italic tracking-tighter mb-1 text-text">
                                {stat.value}
                            </span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary">
                                {stat.label}
                            </span>
                        </Card>
                    ))}
                </div>

                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-2xl font-black italic tracking-tighter uppercase text-text">
                            Referred{' '}
                            <span className="text-primary underline decoration-primary/30">Users ({referralsList.length})</span>
                        </h2>
                        <Badge
                            variant="outline"
                            className="px-4 py-1.5 rounded-xl uppercase font-black italic flex items-center gap-2"
                        >
                            <History size={14} /> 30% Plan Commission
                        </Badge>
                    </div>

                    <div className="space-y-3">
                        {isLoading ? (
                            <Card className="p-6 rounded-[2rem] border-border/30 shadow-sm">
                                <p className="text-xs text-text-secondary font-bold uppercase tracking-widest">
                                    Loading referrals…
                                </p>
                            </Card>
                        ) : referralsList.length > 0 ? (
                            referralsList.map((u, i) => (
                                <Card
                                    key={u.id || String(i)}
                                    className="p-6 rounded-[2rem] flex items-center gap-6 border-border/30 hover:border-primary/30 transition-all shadow-sm"
                                >
                                    <div className="h-12 w-12 rounded-xl bg-background flex items-center justify-center text-primary font-bold">
                                        <Smartphone size={22} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                            <h4 className="font-bold text-sm text-text">
                                                {u.username}
                                            </h4>
                                            <Badge variant="primary" className="text-[10px] uppercase">
                                                {u.isSeller ? 'Seller' : 'Buyer'}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-text-secondary">
                                            {u.email} • Joined {safeDateLabel(u.joinDate)}
                                        </p>
                                    </div>
                                    <CheckCircle2 size={22} className="text-success shrink-0" />
                                </Card>
                            ))
                        ) : (
                            <Card className="p-8 rounded-[2rem] border-border/30 shadow-sm text-center">
                                <p className="text-sm text-text-secondary font-medium">
                                    No referrals yet. Share your ambassador code <strong>{referralCode}</strong> to start earning 30% on every plan subscription.
                                </p>
                            </Card>
                        )}
                    </div>
                </section>
            </div>
        </MainLayout>
    );
}
