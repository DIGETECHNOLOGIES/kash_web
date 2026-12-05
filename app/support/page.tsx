'use client';

import React, { useEffect } from 'react';
import { SUPPORT_WHATSAPP_URL } from '@/utils/support';
import { MessageSquare, ExternalLink } from 'lucide-react';

export default function SupportRedirectPage() {
    useEffect(() => {
        window.location.href = SUPPORT_WHATSAPP_URL;
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="max-w-md w-full p-8 rounded-3xl bg-surface border border-border shadow-xl text-center space-y-6">
                <div className="h-16 w-16 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <MessageSquare size={32} />
                </div>
                <div>
                    <h1 className="text-xl font-black italic uppercase tracking-tight text-text">KASH Customer Support</h1>
                    <p className="text-xs text-text-secondary mt-2">
                        Connecting you with our support team on WhatsApp (+237 652 296 379)...
                    </p>
                </div>
                <a
                    href={SUPPORT_WHATSAPP_URL}
                    className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/20"
                >
                    Open WhatsApp Chat <ExternalLink size={16} />
                </a>
            </div>
        </div>
    );
}
