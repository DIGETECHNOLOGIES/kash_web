'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card } from '@/components/common/Card';
import { ScrollText, ShieldCheck, Loader2 } from 'lucide-react';
import { termsApi, TermItem } from '@/services/api/termsApi';

export default function TermsPage() {
    const { data, isLoading, error } = useQuery({
        queryKey: ['terms-and-conditions'],
        queryFn: () => termsApi.getTerms(),
    });

    const formatLastUpdated = (dateStr?: string) => {
        if (!dateStr) return 'Recently updated';
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
                day: 'numeric'
            });
        } catch {
            return dateStr;
        }
    };

    const terms: TermItem[] = data?.results || data?.terms || [];
    const lastUpdated = data?.last_updated;

    return (
        <MainLayout>
            <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
                <div className="mb-12">
                    <h1 className="text-4xl font-black italic tracking-tighter uppercase flex items-center gap-4">
                        <ScrollText size={40} className="text-primary" />
                        Terms & <span className="text-primary underline decoration-primary/30">Conditions</span>
                    </h1>
                    <p className="mt-4 text-text-secondary font-medium">
                        Last updated: {isLoading ? 'Loading...' : formatLastUpdated(lastUpdated)}
                    </p>
                </div>

                {isLoading ? (
                    <div className="space-y-6">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="animate-pulse space-y-3">
                                <div className="h-7 bg-muted rounded-xl w-1/3" />
                                <div className="h-28 bg-muted/60 rounded-3xl" />
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <Card className="p-8 rounded-3xl border-error/20 bg-error/5 text-center">
                        <p className="text-error font-bold">Failed to load Terms and Conditions.</p>
                        <p className="text-sm text-text-secondary mt-1">Please refresh the page to try again.</p>
                    </Card>
                ) : (
                    <div className="space-y-8">
                        {terms.map((term, index) => {
                            // Give some visual variety to sections
                            const isEscrow = term.title.toLowerCase().includes('escrow') || term.title.toLowerCase().includes('protection');
                            const isDispute = term.title.toLowerCase().includes('dispute') || term.title.toLowerCase().includes('complaint');

                            let cardClasses = "p-6 rounded-3xl bg-surface border-border/60";
                            let textClasses = "text-text-secondary leading-relaxed whitespace-pre-line";

                            if (isEscrow) {
                                cardClasses = "p-6 rounded-3xl bg-primary/5 border-primary/20";
                            } else if (isDispute) {
                                cardClasses = "p-6 rounded-3xl bg-secondary text-white border-none shadow-xl";
                                textClasses = "text-slate-300 leading-relaxed whitespace-pre-line";
                            }

                            return (
                                <section key={term.id || index}>
                                    <h2 className="text-2xl font-black italic uppercase mb-4 tracking-tighter">
                                        {term.title}
                                    </h2>
                                    <Card className={cardClasses}>
                                        <p className={textClasses}>
                                            {term.body}
                                        </p>
                                    </Card>
                                </section>
                            );
                        })}
                    </div>
                )}

                <div className="mt-16 p-8 rounded-[2.5rem] bg-primary flex flex-col md:flex-row items-center gap-8 text-white shadow-2xl shadow-primary/20">
                    <div className="h-16 w-16 min-w-[4rem] rounded-2xl bg-white/20 flex items-center justify-center">
                        <ShieldCheck size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black italic uppercase mb-1">Your privacy matters</h3>
                        <p className="text-white/80 text-sm">Read our Privacy Policy to understand how we protect your data and sensitive information.</p>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
