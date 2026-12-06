'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { MainLayout } from '@/components/layout/MainLayout';
import { WhatsAppPlanCard } from '@/components/whatsapp-assistant/WhatsAppPlanCard';
import { WhatsAppFeatureTable } from '@/components/whatsapp-assistant/WhatsAppFeatureTable';
import { whatsappAssistantApi, WhatsAppPlan } from '@/services/api/whatsappAssistantApi';
import { searchSubscriptionApi, SearchSubscriptionStatus } from '@/services/api/searchSubscriptionApi';
import { authApi } from '@/services/api/authApi';
import { useAuthStore } from '@/store/authStore';
import { storage } from '@/services/storage';
import { Modal } from '@/components/common/Modal';
import { toast } from 'sonner';
import {
    CheckCircle2,
    Sparkles,
    ShieldCheck,
    Smartphone,
    Users,
    Zap,
    HelpCircle,
    ChevronDown,
    ArrowRight,
    Store,
    MessageSquare,
    CreditCard,
    Check,
    Camera,
    Search,
    Award,
    DollarSign,
    Loader2,
    CheckCircle,
    XCircle,
    ExternalLink,
    RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

const FALLBACK_PLANS: WhatsAppPlan[] = [
    {
        id: 1,
        name: 'Free',
        slug: 'free',
        price: '0.00',
        currency: 'XAF',
        monthly_product_limit: 10,
        monthly_product_info_limit: 20,
        max_whatsapp_accounts: 1,
        allow_price_update: false,
        allow_stock_update: false,
        allow_availability_update: false,
        allow_pdf_export: false,
        allow_payment_links: false,
        allow_advanced_automation: false,
        is_active: true,
    },
    {
        id: 2,
        name: 'Basic',
        slug: 'basic',
        price: '1000.00',
        currency: 'XAF',
        monthly_product_limit: 50,
        monthly_product_info_limit: 100,
        max_whatsapp_accounts: 1,
        allow_price_update: true,
        allow_stock_update: true,
        allow_availability_update: true,
        allow_pdf_export: true,
        allow_payment_links: true,
        allow_advanced_automation: false,
        is_active: true,
    },
    {
        id: 3,
        name: 'Business',
        slug: 'business',
        price: '2000.00',
        currency: 'XAF',
        monthly_product_limit: 150,
        monthly_product_info_limit: 300,
        max_whatsapp_accounts: 2,
        allow_price_update: true,
        allow_stock_update: true,
        allow_availability_update: true,
        allow_pdf_export: true,
        allow_payment_links: true,
        allow_advanced_automation: true,
        is_active: true,
    },
    {
        id: 4,
        name: 'Enterprise',
        slug: 'enterprise',
        price: '5000.00',
        currency: 'XAF',
        monthly_product_limit: -1,
        monthly_product_info_limit: -1,
        max_whatsapp_accounts: 10,
        allow_price_update: true,
        allow_stock_update: true,
        allow_availability_update: true,
        allow_pdf_export: true,
        allow_payment_links: true,
        allow_advanced_automation: true,
        is_active: true,
    },
];

type PlanCategory = 'stores' | 'whatsapp_search' | 'visual_search' | 'ambassador';

interface FAQItem {
    question: string;
    answer: string;
}

const FAQS: FAQItem[] = [
    {
        question: 'How does search pricing work on WhatsApp and the Mobile App?',
        answer: 'Searching by text on the KASH app and website is 100% free with unlimited queries. For WhatsApp product sourcing and image/visual search on the app, every user receives 10 free searches per calendar month. Beyond 10 free searches, you can subscribe to 100-150 searches for 1,000 XAF or unlimited searches for 2,500 XAF/month.'
    },
    {
        question: 'How do Ambassador referral commissions work?',
        answer: 'Users designated as KASH Ambassadors receive a unique KA referral code and earn an automatic 30% commission on any subscription completed by users they referred (including both Buyer search plans and Seller WhatsApp Store Assistant plans). Earnings are deposited directly into your KASH Wallet balance and can be withdrawn to Mobile Money anytime.'
    },
    {
        question: 'Can I manage my mobile app account subscriptions from here?',
        answer: 'Yes! Tapping "Manage your account on the website" in your KASH mobile app securely opens this page and automatically authenticates your session. You can activate plans, view remaining search balances, or manage store features without any stress.'
    },
    {
        question: 'How does the KASH WhatsApp Store Assistant work for merchants?',
        answer: 'Once linked using a 6-digit verification code, our AI assistant connects with your store catalog. You can take photos of new items and send them with captions to publish products instantly, check current inventory with natural text or Cameroon Pidgin, export PDF catalogs, and create direct Mobile Money payment links for customers.'
    },
    {
        question: 'How do I pay for my subscriptions?',
        answer: 'Subscriptions are billed in Central African Francs (XAF) using MTN Mobile Money or Orange Money. Payments are processed securely via our direct Fapshi integration.'
    }
];

export default function PricingPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tokenParam = searchParams.get('token');
    const tabParam = searchParams.get('tab') as PlanCategory | null;

    const { isAuthenticated, user, setAuth } = useAuthStore();
    const showSellerPricing = !isAuthenticated || Boolean(user?.has_shop);
    const initialTab: PlanCategory =
        tabParam && (tabParam !== 'stores' || showSellerPricing)
            ? tabParam
            : showSellerPricing
                ? 'stores'
                : 'whatsapp_search';
    const [activeTab, setActiveTab] = useState<PlanCategory>(initialTab);

    useEffect(() => {
        if (!showSellerPricing && activeTab === 'stores') {
            setActiveTab('whatsapp_search');
        }
    }, [showSellerPricing, activeTab]);
    const [plans, setPlans] = useState<WhatsAppPlan[]>(FALLBACK_PLANS);
    const [searchQuota, setSearchQuota] = useState<SearchSubscriptionStatus | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [loading, setLoading] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const [tokenAuthenticated, setTokenAuthenticated] = useState(false);

    // Payment Modal State
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentTitle, setPaymentTitle] = useState('');
    const [paymentPrice, setPaymentPrice] = useState(0);
    const [paymentSubType, setPaymentSubType] = useState<'APP_VISUAL_SEARCH' | 'WHATSAPP_SEARCH' | 'STORE'>('STORE');
    const [paymentPlanCode, setPaymentPlanCode] = useState('');
    const [paymentPhoneNumber, setPaymentPhoneNumber] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'MTN' | 'ORANGE'>('MTN');
    const [paymentStep, setPaymentStep] = useState<'input' | 'initiating' | 'awaiting_confirmation' | 'success' | 'failed'>('input');
    const [paymentMessage, setPaymentMessage] = useState('');
    const [transactionRef, setTransactionRef] = useState('');
    const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

    const cleanupPolling = () => {
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
    };

    useEffect(() => {
        return () => {
            cleanupPolling();
        };
    }, []);

    // Load initial data & handle mobile-to-web authentication (URL hash JWT or signed ?token=)
    useEffect(() => {
        const init = async () => {
            let authenticatedNow = Boolean(storage.getItem('token'));
            let exchangedFromMobile = false;

            // 1. Check client-side hash fragment (#access=...&refresh=...) from mobile app
            if (typeof window !== 'undefined' && window.location.hash) {
                const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
                const hashAccess = hashParams.get('access');
                const hashRefresh = hashParams.get('refresh') || '';
                if (hashAccess) {
                    storage.setItem('token', hashAccess);
                    if (hashRefresh) storage.setItem('refreshToken', hashRefresh);
                    // Remove tokens from URL bar immediately
                    window.history.replaceState(null, '', window.location.pathname + window.location.search);
                    try {
                        const profile = await authApi.getMe();
                        if (profile) {
                            setAuth(profile, hashAccess, hashRefresh);
                            setTokenAuthenticated(true);
                            authenticatedNow = true;
                            exchangedFromMobile = true;
                            toast.success('Authenticated securely via KASH Mobile App!');
                        }
                    } catch (e) {
                        console.error('Failed to hydrate user from mobile hash token', e);
                    }
                }
            }

            // 2. Always exchange signed ?token= if hash didn't already succeed (overrides any stale localStorage token)
            if (!exchangedFromMobile && tokenParam) {
                try {
                    const authRes = await whatsappAssistantApi.exchangeWebToken(tokenParam);
                    if (authRes.access) {
                        storage.setItem('token', authRes.access);
                        if (authRes.refresh) storage.setItem('refreshToken', authRes.refresh);
                        let hydratedUser = authRes.user;
                        try {
                            const fullProfile = await authApi.getMe();
                            if (fullProfile) hydratedUser = fullProfile;
                        } catch {
                            // keep returned user
                        }
                        if (hydratedUser) {
                            setAuth(hydratedUser, authRes.access, authRes.refresh || '');
                        }
                        setTokenAuthenticated(true);
                        authenticatedNow = true;
                        toast.success('Authenticated securely via KASH Mobile App!');
                        // Clean ?token= from URL while preserving ?tab=
                        if (typeof window !== 'undefined') {
                            const url = new URL(window.location.href);
                            url.searchParams.delete('token');
                            window.history.replaceState(null, '', url.pathname + url.search);
                        }
                    }
                } catch (e) {
                    console.error('Failed to exchange web session token', e);
                }
            }

            try {
                setLoading(true);
                const [fetchedPlans, quotaRes] = await Promise.all([
                    whatsappAssistantApi.getPlans().catch(() => FALLBACK_PLANS),
                    authenticatedNow
                        ? searchSubscriptionApi.getStatus().catch(() => null)
                        : Promise.resolve(null),
                ]);
                if (fetchedPlans && fetchedPlans.length > 0) {
                    setPlans(fetchedPlans);
                }
                if (quotaRes) {
                    setSearchQuota(quotaRes);
                }
            } catch (err) {
                console.warn('Could not load all pricing data:', err);
            } finally {
                setLoading(false);
            }
        };

        init();
    }, [tokenParam, setAuth]);

    const handlePhoneChange = (val: string) => {
        setPaymentPhoneNumber(val);
        const digits = val.replace(/\D/g, '');
        const clean = digits.startsWith('237') ? digits.slice(3) : digits.startsWith('0') ? digits.slice(1) : digits;
        if (clean.length >= 2) {
            const p2 = clean.slice(0, 2);
            const p3 = clean.slice(0, 3);
            if (p2 === '69' || ['655', '656', '657', '658', '659'].includes(p3)) {
                setPaymentMethod('ORANGE');
            } else if (p2 === '67' || p2 === '68' || ['650', '651', '652', '653', '654'].includes(p3)) {
                setPaymentMethod('MTN');
            }
        }
    };

    const openStorePayment = (slug: string) => {
        if (!isAuthenticated && !storage.getItem('token')) {
            toast.info('Please log in to subscribe to a store plan.');
            router.push(`/login?redirect=${encodeURIComponent('/pricing?tab=stores')}`);
            return;
        }
        if (slug === 'free') {
            router.push('/dashboard/whatsapp-assistant/plans');
            return;
        }
        const targetPlan = plans.find(p => p.slug === slug);
        if (!targetPlan) return;

        setPaymentTitle(`Store Automation: ${targetPlan.name} Plan`);
        const price = billingCycle === 'yearly'
            ? (targetPlan.yearly_price ? Number(targetPlan.yearly_price) : Math.round(Number(targetPlan.price) * 12 * 0.8))
            : Number(targetPlan.price);
        setPaymentPrice(price);
        setPaymentSubType('STORE');
        setPaymentPlanCode(slug);
        const cleanUserPhone = (user?.number || '').replace(/^\+?237/, '').replace(/^0/, '');
        handlePhoneChange(cleanUserPhone);
        setPaymentStep('input');
        setPaymentMessage('');
        setPaymentModalOpen(true);
    };

    const openSearchPayment = (subType: 'APP_VISUAL_SEARCH' | 'WHATSAPP_SEARCH', planCode: string, title: string, price: number) => {
        if (!isAuthenticated) {
            toast.info('Please create an account or log in to subscribe to search plans.');
            router.push(`/register?redirect=/pricing?tab=${activeTab}`);
            return;
        }

        setPaymentTitle(title);
        setPaymentPrice(price);
        setPaymentSubType(subType);
        setPaymentPlanCode(planCode);
        const cleanUserPhone = (user?.number || '').replace(/^\+?237/, '').replace(/^0/, '');
        handlePhoneChange(cleanUserPhone);
        setPaymentStep('input');
        setPaymentMessage('');
        setPaymentModalOpen(true);
    };

    const executePayment = async () => {
        const cleanPhone = paymentPhoneNumber.replace(/\D/g, '');
        if (cleanPhone.length < 9) {
            toast.error('Please enter a valid 9-digit Cameroon phone number (e.g. 677 123 456).');
            return;
        }

        setPaymentStep('initiating');
        setPaymentMessage('Connecting to mobile operator...');

        try {
            if (paymentSubType === 'STORE') {
                const res = await whatsappAssistantApi.createSubscription(
                    paymentPlanCode,
                    undefined,
                    paymentPhoneNumber,
                    paymentMethod,
                    billingCycle
                );

                if (res.direct_pay && res.transaction_reference) {
                    setTransactionRef(res.transaction_reference);
                    setPaymentStep('awaiting_confirmation');
                    setPaymentMessage(res.message || 'Please check your phone and enter your Mobile Money PIN.');
                    startPollingPayment(res.transaction_reference, 'STORE');
                } else if (res.checkout_url) {
                    window.location.href = res.checkout_url;
                } else {
                    setPaymentStep('failed');
                    setPaymentMessage(res.message || 'Could not initiate store payment.');
                }
            } else {
                const res = await searchSubscriptionApi.createOrder({
                    subscription_type: paymentSubType,
                    plan_code: paymentPlanCode,
                    phone_number: paymentPhoneNumber,
                    redirect_url: window.location.href,
                });

                if (res.direct_pay && (res.trans_id || res.transaction_reference)) {
                    const transId = res.trans_id || res.transaction_reference || '';
                    setTransactionRef(transId);
                    setPaymentStep('awaiting_confirmation');
                    setPaymentMessage(res.message || 'Please check your phone and enter your Mobile Money PIN.');
                    startPollingPayment(transId, 'SEARCH');
                } else if (res.checkout_url) {
                    window.location.href = res.checkout_url;
                } else {
                    setPaymentStep('failed');
                    setPaymentMessage(res.message || 'Could not initiate search subscription payment.');
                }
            }
        } catch (err: any) {
            setPaymentStep('failed');
            setPaymentMessage(err?.message || 'Payment initiation failed. Please try again.');
        }
    };

    const startPollingPayment = (transId: string, type: 'STORE' | 'SEARCH') => {
        cleanupPolling();
        let attempts = 0;
        const maxAttempts = 36; // 3 minutes

        pollIntervalRef.current = setInterval(async () => {
            attempts += 1;
            try {
                if (type === 'STORE') {
                    const verifyRes = await whatsappAssistantApi.verifyPayment(transId);
                    if (verifyRes.status === 'active' || verifyRes.status === 'SUCCESSFUL') {
                        cleanupPolling();
                        setPaymentStep('success');
                        setPaymentMessage('Payment successful! Your store subscription is now active.');
                        toast.success('Store subscription activated!');
                    } else if (verifyRes.status === 'FAILED' || verifyRes.status === 'EXPIRED') {
                        cleanupPolling();
                        setPaymentStep('failed');
                        setPaymentMessage(verifyRes.message || 'Payment was declined or timed out.');
                    }
                } else {
                    const verifyRes = await searchSubscriptionApi.verifyPayment(transId);
                    if (verifyRes.status === 'SUCCESSFUL' || verifyRes.status === 'active') {
                        cleanupPolling();
                        setPaymentStep('success');
                        setPaymentMessage('Payment successful! Your search subscription quota has been updated.');
                        toast.success('Search plan activated!');
                        // Refresh quota
                        searchSubscriptionApi.getStatus().then(q => q && setSearchQuota(q)).catch(() => {});
                    } else if (verifyRes.status === 'FAILED' || verifyRes.status === 'EXPIRED') {
                        cleanupPolling();
                        setPaymentStep('failed');
                        setPaymentMessage(verifyRes.message || 'Payment was cancelled or timed out.');
                    }
                }
            } catch (e) {
                console.warn('Poll error, retrying...', e);
            }

            if (attempts >= maxAttempts) {
                cleanupPolling();
                setPaymentStep('failed');
                setPaymentMessage('Verification timed out. If you entered your PIN, your plan will activate shortly.');
            }
        }, 5000);
    };

    return (
        <MainLayout>
            <div className="max-w-7xl mx-auto py-8 sm:py-12 px-3 sm:px-6">
                {/* Mobile App Auth Banner */}
                {tokenAuthenticated && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-8 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-between text-xs sm:text-sm"
                    >
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                            <span>
                                Logged in as <strong>{user?.username || user?.number}</strong> via your mobile app. Your subscriptions apply automatically.
                            </span>
                        </div>
                        {user?.is_ambassador && (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-black text-[11px] uppercase tracking-wider">
                                Ambassador Active (30%)
                            </span>
                        )}
                    </motion.div>
                )}

                {/* Hero Header */}
                <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider mb-5">
                        <Sparkles size={14} className="animate-pulse" />
                        <span>KASH Plans &amp; Account Management</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black italic tracking-tighter uppercase mb-4 text-text">
                        Simple, Fair <span className="text-primary underline decoration-primary/30">Pricing</span>
                    </h1>

                    <p className="text-sm sm:text-base text-text-secondary leading-relaxed font-medium">
                        Standard marketplace text search and store creation are completely free. Upgrade for high-volume WhatsApp sourcing, AI multimodal visual search, or automated WhatsApp store operations.
                    </p>

                    {/* Active User Quota Overview if Authenticated */}
                    {isAuthenticated && searchQuota && (
                        <div className="mt-6 p-4 rounded-3xl bg-surface border border-border inline-flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-semibold text-text shadow-sm">
                            <div className="flex items-center gap-2">
                                <Camera size={16} className="text-primary" />
                                <span>
                                    Visual Search:{' '}
                                    <strong className="text-primary">
                                        {searchQuota.visual_search.is_unlimited
                                            ? 'Unlimited'
                                            : `${searchQuota.visual_search.free_remaining + searchQuota.visual_search.paid_remaining} left`}
                                    </strong>
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <MessageSquare size={16} className="text-emerald-500" />
                                <span>
                                    WhatsApp Sourcing:{' '}
                                    <strong className="text-emerald-600 dark:text-emerald-400">
                                        {searchQuota.whatsapp_search.is_unlimited
                                            ? 'Unlimited'
                                            : `${searchQuota.whatsapp_search.free_remaining + searchQuota.whatsapp_search.paid_remaining} left`}
                                    </strong>
                                </span>
                            </div>
                            {user?.is_ambassador && (
                                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                                    <Award size={16} />
                                    <span>30% Ambassador Commission Active</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Plan Navigation Tabs */}
                <div className="flex justify-center mb-10 px-1">
                    <div className="bg-surface p-1.5 rounded-2xl flex flex-wrap justify-center items-center gap-1.5 border border-border shadow-sm">
                        {showSellerPricing && (
                            <button
                                type="button"
                                onClick={() => setActiveTab('stores')}
                                className={cn(
                                    "flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer",
                                    activeTab === 'stores'
                                        ? "bg-primary text-white shadow-sm"
                                        : "text-text-secondary hover:text-text hover:bg-background"
                                )}
                            >
                                <Store size={16} className={activeTab === 'stores' ? "text-white" : "text-primary"} />
                                <span>Seller Plans</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => setActiveTab('whatsapp_search')}
                            className={cn(
                                "flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer",
                                activeTab === 'whatsapp_search'
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-text-secondary hover:text-text hover:bg-background"
                            )}
                        >
                            <MessageSquare size={16} className={activeTab === 'whatsapp_search' ? "text-white" : "text-emerald-500"} />
                            <span>WhatsApp Sourcing</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('visual_search')}
                            className={cn(
                                "flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer",
                                activeTab === 'visual_search'
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-text-secondary hover:text-text hover:bg-background"
                            )}
                        >
                            <Camera size={16} className={activeTab === 'visual_search' ? "text-white" : "text-blue-500"} />
                            <span>AI &amp; Visual Search</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('ambassador')}
                            className={cn(
                                "flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer",
                                activeTab === 'ambassador'
                                    ? "bg-amber-500 text-slate-950 shadow-sm"
                                    : "text-text-secondary hover:text-text hover:bg-background"
                            )}
                        >
                            <Award size={16} className={activeTab === 'ambassador' ? "text-slate-950" : "text-amber-500"} />
                            <span>Ambassador 30%</span>
                        </button>
                    </div>
                </div>

                {/* TAB 1: STORE AUTOMATION */}
                {showSellerPricing && activeTab === 'stores' && (
                    <div>
                        {/* Billing cycle switch */}
                        <div className="flex justify-center mb-8">
                            <div className="bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl flex items-center gap-1 shadow-inner border border-slate-200 dark:border-slate-700">
                                <button
                                    type="button"
                                    onClick={() => setBillingCycle('monthly')}
                                    className={cn(
                                        "px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all",
                                        billingCycle === 'monthly'
                                            ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                                            : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                                    )}
                                >
                                    Monthly
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setBillingCycle('yearly')}
                                    className={cn(
                                        "px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2",
                                        billingCycle === 'yearly'
                                            ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                                            : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                                    )}
                                >
                                    <span>Yearly</span>
                                    <span className={cn(
                                        "px-2 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider",
                                        billingCycle === 'yearly'
                                            ? "bg-white text-emerald-700"
                                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                    )}>
                                        Save 20%
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch mb-20">
                            {plans.map((plan) => (
                                <WhatsAppPlanCard
                                    key={plan.slug}
                                    plan={plan}
                                    isCurrentPlan={false}
                                    billingCycle={billingCycle}
                                    onSelectPlan={openStorePayment}
                                    loading={loading}
                                />
                            ))}
                        </div>

                        {/* Detailed Table */}
                        <section className="mb-20">
                            <div className="text-center max-w-2xl mx-auto mb-10">
                                <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter uppercase mb-3 text-slate-900 dark:text-white">
                                    Compare Store <span className="text-primary">Features</span>
                                </h2>
                                <p className="text-sm text-text-secondary">
                                    Granular capabilities across Free, Basic, Business, and Enterprise plans.
                                </p>
                            </div>
                            <WhatsAppFeatureTable />
                        </section>
                    </div>
                )}

                {/* TAB 2: WHATSAPP SEARCH / SOURCING */}
                {activeTab === 'whatsapp_search' && (
                    <div className="mb-20 max-w-5xl mx-auto">
                        <div className="text-center max-w-2xl mx-auto mb-10">
                            <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter uppercase mb-3 text-slate-900 dark:text-white">
                                WhatsApp <span className="text-emerald-500">Product Sourcing</span>
                            </h2>
                            <p className="text-sm text-text-secondary">
                                Send a product photo or query to the KASH WhatsApp bot to instantly find prices, vendors, and availability across Cameroon.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                            {/* Free Tier */}
                            <div className="p-8 rounded-3xl bg-surface border border-border shadow-sm flex flex-col justify-between">
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                        Included Free
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        10 Free Searches
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        Refreshes automatically at the beginning of each calendar month.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        0 <span className="text-xs text-text-secondary font-medium">XAF / mo</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>10 WhatsApp image/text sourcing queries</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Instant vendor matching</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Verified merchant prices</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="mt-8 pt-4 border-t border-border">
                                    <span className="text-xs font-bold text-emerald-600 block text-center">
                                        Active For All WhatsApp Users
                                    </span>
                                </div>
                            </div>

                            {/* 100 Searches Plan */}
                            <div className="p-8 rounded-3xl bg-surface border-2 border-emerald-500/50 shadow-lg flex flex-col justify-between relative overflow-hidden">
                                <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1 rounded-bl-xl">
                                    Popular
                                </div>
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        Standard Pack
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        100 Searches
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        Perfect for regular shoppers and price-checkers.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        1,000 <span className="text-xs text-text-secondary font-medium">XAF</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>100 AI WhatsApp sourcing queries</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Valid for 30 days from purchase</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Direct vendor WhatsApp contact links</span>
                                        </li>
                                    </ul>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openSearchPayment('WHATSAPP_SEARCH', 'WA_100', 'WhatsApp 100 Searches Pack', 1000)}
                                    className="mt-8 w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <CreditCard size={16} />
                                    <span>Subscribe (1,000 XAF)</span>
                                </button>
                            </div>

                            {/* Unlimited Searches Plan */}
                            <div className="p-8 rounded-3xl bg-surface border border-border shadow-sm flex flex-col justify-between">
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-primary/10 text-primary">
                                        Heavy Buyers
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        Unlimited Searches
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        Unlimited sourcing for resellers and power buyers.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        2,500 <span className="text-xs text-text-secondary font-medium">XAF / mo</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Unlimited WhatsApp sourcing queries</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Zero quota caps for 30 days</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Fastest multimodal AI vector response</span>
                                        </li>
                                    </ul>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openSearchPayment('WHATSAPP_SEARCH', 'WA_UNLIMITED', 'WhatsApp Unlimited Sourcing Plan', 2500)}
                                    className="mt-8 w-full py-3.5 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <Zap size={16} />
                                    <span>Get Unlimited (2,500 XAF)</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: VISUAL SEARCH (APP & WEB) */}
                {activeTab === 'visual_search' && (
                    <div className="mb-20 max-w-5xl mx-auto">
                        <div className="text-center max-w-2xl mx-auto mb-10">
                            <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter uppercase mb-3 text-slate-900 dark:text-white">
                                App &amp; Web <span className="text-blue-500">AI Smart &amp; Visual Search</span>
                            </h2>
                            <p className="text-sm text-text-secondary">
                                Standard keyword search is <strong>100% free and unlimited</strong>. Use AI Smart Search (&ldquo;Describe what you want&rdquo;) and photo matching with vectors &amp; vision — includes 10 free searches every month.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                            {/* Free Tier */}
                            <div className="p-8 rounded-3xl bg-surface border border-border shadow-sm flex flex-col justify-between">
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                        Always Free
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        Free Tier
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        Text search is unlimited. Plus 10 free camera image searches each month.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        0 <span className="text-xs text-text-secondary font-medium">XAF</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span><strong>Unlimited</strong> text and keyword searches</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span><strong>10 free image searches</strong> every month</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Works on both mobile app &amp; web</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="mt-8 pt-4 border-t border-border">
                                    <span className="text-xs font-bold text-blue-600 block text-center">
                                        Default On All Accounts
                                    </span>
                                </div>
                            </div>

                            {/* 150 Searches Plan */}
                            <div className="p-8 rounded-3xl bg-surface border-2 border-blue-500/50 shadow-lg flex flex-col justify-between relative overflow-hidden">
                                <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1 rounded-bl-xl">
                                    Best Value
                                </div>
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                        150 Images
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        150 Visual Searches
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        Find fashion, electronics, and accessories by snapping pictures.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        1,000 <span className="text-xs text-text-secondary font-medium">XAF</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>150 AI multimodal image searches</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Valid for 30 days from activation</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Instant rank matching by visual similarity</span>
                                        </li>
                                    </ul>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openSearchPayment('APP_VISUAL_SEARCH', 'APP_150', '150 Visual Searches Pack', 1000)}
                                    className="mt-8 w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <CreditCard size={16} />
                                    <span>Subscribe (1,000 XAF)</span>
                                </button>
                            </div>

                            {/* Unlimited Visual Searches */}
                            <div className="p-8 rounded-3xl bg-surface border border-border shadow-sm flex flex-col justify-between">
                                <div>
                                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-primary/10 text-primary">
                                        Unlimited AI
                                    </span>
                                    <h3 className="text-2xl font-black italic uppercase mt-4 mb-2 text-slate-900 dark:text-white">
                                        Unlimited Visual
                                    </h3>
                                    <p className="text-xs text-text-secondary mb-6">
                                        No limits on camera searches across the entire KASH marketplace.
                                    </p>
                                    <div className="text-3xl font-black text-slate-900 dark:text-white mb-6">
                                        2,500 <span className="text-xs text-text-secondary font-medium">XAF / mo</span>
                                    </div>
                                    <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Unlimited visual searches for 30 days</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Priority AI image processing queue</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check size={16} className="text-emerald-500 shrink-0" />
                                            <span>Seamless sync on mobile &amp; web</span>
                                        </li>
                                    </ul>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openSearchPayment('APP_VISUAL_SEARCH', 'APP_UNLIMITED', 'Unlimited Visual Search Plan', 2500)}
                                    className="mt-8 w-full py-3.5 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                                >
                                    <Zap size={16} />
                                    <span>Get Unlimited (2,500 XAF)</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: AMBASSADOR PROGRAM */}
                {activeTab === 'ambassador' && (
                    <div className="mb-20 max-w-4xl mx-auto">
                        <div className="p-8 sm:p-12 rounded-3xl bg-surface border border-amber-500/30 shadow-xl">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-8">
                                <div className="space-y-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider">
                                        <Award size={14} />
                                        <span>Earn 30% Subscription Commission</span>
                                    </div>
                                    <h2 className="text-3xl sm:text-4xl font-black italic tracking-tighter uppercase text-text">
                                        KASH Ambassador <span className="text-amber-500">Program</span>
                                    </h2>
                                    <p className="text-sm text-text-secondary leading-relaxed">
                                        When you are marked as a KASH Ambassador, you receive a unique <strong>KA referral code</strong> and automatically earn <strong>30% commission</strong> whenever someone you refer subscribes to any buyer or seller plan.
                                    </p>
                                </div>
                                <div className="p-6 rounded-2xl bg-amber-500 text-slate-950 text-center shrink-0 w-full sm:w-auto shadow-lg">
                                    <div className="text-4xl font-black">30%</div>
                                    <div className="text-xs font-bold uppercase tracking-wider">Payout on Any Plan</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                                <div className="p-5 rounded-2xl bg-background border border-border">
                                    <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                                        <Users size={20} />
                                    </div>
                                    <h4 className="font-bold text-sm text-text mb-1">1. Share Your KA Code</h4>
                                    <p className="text-xs text-text-secondary leading-relaxed">
                                        Give your unique 6-digit KA ambassador code to buyers and sellers to enter during signup.
                                    </p>
                                </div>

                                <div className="p-5 rounded-2xl bg-background border border-border">
                                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                                        <CreditCard size={20} />
                                    </div>
                                    <h4 className="font-bold text-sm text-text mb-1">2. Referral Subscribes</h4>
                                    <p className="text-xs text-text-secondary leading-relaxed">
                                        Works on every paid plan — Seller Store Automation, WhatsApp Sourcing, and Visual Search.
                                    </p>
                                </div>

                                <div className="p-5 rounded-2xl bg-background border border-border">
                                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
                                        <DollarSign size={20} />
                                    </div>
                                    <h4 className="font-bold text-sm text-text mb-1">3. Automatic Wallet Credit</h4>
                                    <p className="text-xs text-text-secondary leading-relaxed">
                                        30% is automatically added to your KASH Wallet available balance for instant Mobile Money withdrawal.
                                    </p>
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl bg-background border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-xs text-text-secondary">
                                    Interested in becoming a KASH Ambassador? Message KASH Support on WhatsApp to apply.
                                </div>
                                <a
                                    href={`https://wa.me/237652296379?text=${encodeURIComponent(
                                        `Hello KASH Support, I want to become a KASH Ambassador. My name is ${user?.username || ''}.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs uppercase tracking-wider hover:bg-primary-dark transition-all shrink-0"
                                >
                                    Become an Ambassador
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {/* FAQ Accordion */}
                <section className="mb-20 max-w-3xl mx-auto">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter uppercase mb-3 text-slate-900 dark:text-white">
                            Frequently Asked <span className="text-primary">Questions</span>
                        </h2>
                        <p className="text-sm text-text-secondary">
                            Everything you need to know about plans, search quotas, and payments.
                        </p>
                    </div>

                    <div className="space-y-4">
                        {FAQS.map((faq, idx) => {
                            const isOpen = openFaq === idx;
                            return (
                                <div
                                    key={idx}
                                    className="rounded-2xl border border-border bg-surface dark:bg-slate-800 overflow-hidden transition-all shadow-sm"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                                        className="w-full flex items-center justify-between p-5 text-left font-bold text-sm sm:text-base text-slate-900 dark:text-white hover:text-primary transition-colors"
                                    >
                                        <span className="flex items-center gap-3">
                                            <HelpCircle size={18} className="text-primary shrink-0" />
                                            {faq.question}
                                        </span>
                                        <ChevronDown
                                            size={18}
                                            className={`transform transition-transform duration-200 text-text-secondary ${
                                                isOpen ? 'rotate-180 text-primary' : ''
                                            }`}
                                        />
                                    </button>

                                    <AnimatePresence initial={false}>
                                        {isOpen && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-text-secondary leading-relaxed border-t border-border/50">
                                                    {faq.answer}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </div>

            {/* Direct Mobile Money Payment Modal */}
            <Modal
                isOpen={paymentModalOpen}
                onClose={() => {
                    cleanupPolling();
                    setPaymentModalOpen(false);
                }}
                title={paymentTitle || 'Subscribe to Plan'}
                className="max-w-md"
            >
                <div className="p-6 space-y-5">
                    {paymentStep === 'input' && (
                        <>
                            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 text-center">
                                <span className="text-xs text-text-secondary font-medium">Total Amount Due</span>
                                <div className="text-3xl font-black text-primary mt-1">
                                    {paymentPrice.toLocaleString()} <span className="text-xs text-text-secondary">XAF</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                    Mobile Money Provider
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod('MTN')}
                                        className={cn(
                                            "p-3 rounded-2xl border-2 flex items-center justify-center gap-2 text-xs font-black uppercase transition-all",
                                            paymentMethod === 'MTN'
                                                ? "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                                : "border-border text-text-secondary hover:border-slate-400"
                                        )}
                                    >
                                        <span>MTN MoMo</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod('ORANGE')}
                                        className={cn(
                                            "p-3 rounded-2xl border-2 flex items-center justify-center gap-2 text-xs font-black uppercase transition-all",
                                            paymentMethod === 'ORANGE'
                                                ? "border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-400"
                                                : "border-border text-text-secondary hover:border-slate-400"
                                        )}
                                    >
                                        <span>Orange Money</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                    Phone Number
                                </label>
                                <div className="relative">
                                    <input
                                        type="tel"
                                        placeholder="677 123 456"
                                        value={paymentPhoneNumber}
                                        onChange={(e) => handlePhoneChange(e.target.value)}
                                        className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                                    />
                                    <Smartphone size={18} className="absolute right-4 top-3.5 text-text-secondary pointer-events-none" />
                                </div>
                                <p className="text-[11px] text-text-secondary">
                                    Enter your 9-digit Cameroon MTN or Orange Money number. You will receive an instant prompt to confirm with your PIN.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={executePayment}
                                className="w-full py-4 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black text-sm uppercase tracking-wider transition-all shadow-xl active:scale-95 flex items-center justify-center gap-2 mt-4"
                            >
                                <Zap size={18} />
                                <span>Pay {paymentPrice.toLocaleString()} XAF</span>
                            </button>
                        </>
                    )}

                    {paymentStep === 'initiating' && (
                        <div className="py-10 text-center space-y-4">
                            <Loader2 size={40} className="animate-spin text-primary mx-auto" />
                            <h4 className="text-lg font-black text-slate-900 dark:text-white">Connecting to Operator</h4>
                            <p className="text-xs text-text-secondary">{paymentMessage}</p>
                        </div>
                    )}

                    {paymentStep === 'awaiting_confirmation' && (
                        <div className="py-8 text-center space-y-5">
                            <div className="h-16 w-16 rounded-full bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center animate-pulse">
                                <Smartphone size={32} />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-lg font-black text-slate-900 dark:text-white">Check Your Phone</h4>
                                <p className="text-xs text-text-secondary leading-relaxed">
                                    A payment authorization prompt of <strong>{paymentPrice.toLocaleString()} XAF</strong> was sent to <strong>{paymentPhoneNumber}</strong>.
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-text-secondary">
                                Transaction: {transactionRef}
                            </div>
                            <p className="text-xs text-text-secondary flex items-center justify-center gap-2">
                                <Loader2 size={14} className="animate-spin text-primary" />
                                Waiting for PIN confirmation...
                            </p>
                        </div>
                    )}

                    {paymentStep === 'success' && (
                        <div className="py-8 text-center space-y-5">
                            <div className="h-16 w-16 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                                <CheckCircle size={36} />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-xl font-black text-slate-900 dark:text-white">Subscription Active!</h4>
                                <p className="text-xs text-text-secondary leading-relaxed">{paymentMessage}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPaymentModalOpen(false);
                                    cleanupPolling();
                                }}
                                className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-black text-xs uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-md"
                            >
                                Done
                            </button>
                        </div>
                    )}

                    {paymentStep === 'failed' && (
                        <div className="py-8 text-center space-y-5">
                            <div className="h-16 w-16 rounded-full bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
                                <XCircle size={36} />
                            </div>
                            <div className="space-y-1">
                                <h4 className="text-xl font-black text-slate-900 dark:text-white">Payment Incomplete</h4>
                                <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">{paymentMessage}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPaymentStep('input')}
                                className="w-full py-3.5 rounded-2xl bg-primary text-white font-black text-xs uppercase tracking-wider hover:bg-primary/90 transition-all shadow-md flex items-center justify-center gap-2"
                            >
                                <RefreshCw size={16} />
                                <span>Try Again</span>
                            </button>
                        </div>
                    )}
                </div>
            </Modal>
        </MainLayout>
    );
}
