"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { productApi } from '@/services/api/productApi';
import { searchSubscriptionApi } from '@/services/api/searchSubscriptionApi';
import { useAuthStore } from '@/store/authStore';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProductCard } from '@/components/common/ProductCard';
import { Button } from '@/components/common/Button';
import { useLocationStore } from '@/store/locationStore';
import { toast } from 'sonner';
import {
    Search,
    SlidersHorizontal,
    ChevronLeft,
    ChevronRight,
    X,
    MapPin,
    Navigation,
    Map as MapIcon,
    Compass,
    Check,
    Sparkles,
    Camera,
    Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Dynamically import LeafletMap without SSR
const LeafletMap = dynamic(() => import('@/components/map/LeafletMap'), {
    ssr: false,
    loading: () => (
        <div className="h-72 w-full rounded-3xl bg-surface border border-border animate-pulse flex items-center justify-center text-text-secondary text-sm font-bold">
            Loading interactive free map...
        </div>
    ),
});

function ProductsContent() {
    const { t } = useTranslation();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isAuthenticated } = useAuthStore();

    // Normal SQL search: manual submit only (NO real-time filtering)
    const initialSearch = searchParams.get('search') || '';
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [submittedSearch, setSubmittedSearch] = useState(initialSearch);
    const [page, setPage] = useState(1);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [showMap, setShowMap] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(
        searchParams.get('category') ? Number(searchParams.get('category')) : null
    );

    // AI Smart & Visual Search ("Describe what you want")
    const [aiDescription, setAiDescription] = useState('');
    const [aiImageFile, setAiImageFile] = useState<File | null>(null);
    const [aiImagePreview, setAiImagePreview] = useState<string | null>(null);
    const [isAiSearching, setIsAiSearching] = useState(false);
    const [aiResults, setAiResults] = useState<any[] | null>(null);
    const [aiReason, setAiReason] = useState<string | null>(null);
    const [aiQuota, setAiQuota] = useState<{
        free_used: number;
        free_limit: number;
        free_remaining: number;
        paid_remaining: number;
        is_unlimited: boolean;
        tier: string;
    } | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    // Global user location store
    const {
        latitude,
        longitude,
        locationName,
        isGps,
        setCoordinates,
        detectGpsLocation,
        clearLocation,
    } = useLocationStore();
    const [detectingGps, setDetectingGps] = useState(false);

    useEffect(() => {
        const paramSearch = searchParams.get('search') || '';
        setSearchInput(paramSearch);
        setSubmittedSearch(paramSearch);
        setSelectedCategory(searchParams.get('category') ? Number(searchParams.get('category')) : null);
    }, [searchParams]);

    // Load user's AI search quota when authenticated
    useEffect(() => {
        let mounted = true;
        if (!isAuthenticated) {
            setAiQuota(null);
            return;
        }
        searchSubscriptionApi
            .getStatus()
            .then((status) => {
                if (mounted && status?.visual_search) {
                    setAiQuota(status.visual_search);
                }
            })
            .catch(() => {});
        return () => {
            mounted = false;
        };
    }, [isAuthenticated]);

    const handleNormalSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setAiResults(null);
        setAiReason(null);
        setPage(1);
        setSubmittedSearch(searchInput.trim());
    };

    const handleAiImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAiImageFile(file);
        const url = URL.createObjectURL(file);
        setAiImagePreview(url);
    };

    const clearAiImage = () => {
        if (aiImagePreview) URL.revokeObjectURL(aiImagePreview);
        setAiImageFile(null);
        setAiImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleAiSmartSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        const desc = aiDescription.trim();
        if (!desc && !aiImageFile) {
            toast.info('Please describe what you want or upload a product image.');
            return;
        }
        if (!isAuthenticated) {
            toast.info('Please log in to use AI Smart & Visual Search (10 free searches/month).');
            router.push('/login?redirect=/products');
            return;
        }

        setIsAiSearching(true);
        try {
            const res = await productApi.aiSmartSearch({
                description: desc || undefined,
                imageFile: aiImageFile,
            });
            if (res.usage) {
                setAiQuota(res.usage);
            }
            setAiResults(res.results);
            setAiReason(res.aiReason || null);
            toast.success(`Found ${res.results.length} accurate match${res.results.length === 1 ? '' : 'es'}`);
        } catch (err: any) {
            if (err?.usage) {
                setAiQuota(err.usage);
            }
            if (err?.limitReached || err?.status === 403) {
                toast.error('You have used all 10 free AI searches this month. Upgrade your plan to continue.');
                router.push('/pricing?tab=visual_search');
            } else if (err?.authRequired || err?.status === 401) {
                toast.info('Please log in to use AI Smart Search.');
                router.push('/login?redirect=/products');
            } else {
                toast.error(err?.message || 'AI search failed. Please try again.');
            }
        } finally {
            setIsAiSearching(false);
        }
    };

    const { data: productsData, isLoading } = useQuery({
        queryKey: ['products', page, submittedSearch, selectedCategory, latitude, longitude],
        queryFn: () =>
            productApi.listProducts(
                {
                    search: submittedSearch || undefined,
                    category: selectedCategory || undefined,
                    latitude: latitude || undefined,
                    longitude: longitude || undefined,
                },
                page
            ),
    });

    const displayedProducts = aiResults !== null ? aiResults : (productsData?.results || []);
    const isOutOfAiQuota =
        isAuthenticated &&
        aiQuota &&
        !aiQuota.is_unlimited &&
        aiQuota.free_remaining <= 0 &&
        aiQuota.paid_remaining <= 0;

    const aiQuotaLabel = !isAuthenticated
        ? '10 free searches/month (Log in)'
        : !aiQuota
            ? '10 free searches/month'
            : aiQuota.is_unlimited
                ? 'Unlimited AI Searches Active'
                : aiQuota.free_remaining > 0
                    ? `${aiQuota.free_remaining} / ${aiQuota.free_limit} free searches left this month`
                    : aiQuota.paid_remaining > 0
                        ? `${aiQuota.paid_remaining} paid searches left`
                        : '0 free searches left this month';

    const { data: categoriesData } = useQuery({
        queryKey: ['categories'],
        queryFn: () => productApi.listCategories(),
    });

    const handleGpsClick = async () => {
        setDetectingGps(true);
        try {
            await detectGpsLocation();
        } finally {
            setDetectingGps(false);
        }
    };

    const mapItems = (productsData?.results || [])
        .filter((p) => p.latitude && p.longitude)
        .map((p) => ({
            id: p.id,
            name: p.name,
            latitude: p.latitude,
            longitude: p.longitude,
            price: p.price,
            shopName: p.shopName,
            distance_km: p.distance_km,
        }));

    return (
        <MainLayout>
            {/* Hyper-Local Bar with GPS & Free Leaflet Maps */}
            <div className="mb-6 p-4 rounded-3xl bg-surface border border-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-primary font-black text-sm uppercase tracking-wider">
                        <MapPin size={18} />
                        <span>Distance Priority:</span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Quick Bamenda / Bambili neighborhood presets */}
                        <button
                            type="button"
                            onClick={() => setCoordinates(5.9897, 10.2526, 'Bambili (Bamenda)')}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1 ${
                                latitude && Math.abs(latitude - 5.9897) < 0.01
                                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                                    : 'bg-muted/60 hover:bg-muted text-text-secondary'
                            }`}
                        >
                            {latitude && Math.abs(latitude - 5.9897) < 0.01 && <Check size={12} />}
                            Bambili
                        </button>

                        <button
                            type="button"
                            onClick={() => setCoordinates(5.9592, 10.1580, 'Commercial Avenue (Bamenda)')}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1 ${
                                latitude && Math.abs(latitude - 5.9592) < 0.01
                                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                                    : 'bg-muted/60 hover:bg-muted text-text-secondary'
                            }`}
                        >
                            {latitude && Math.abs(latitude - 5.9592) < 0.01 && <Check size={12} />}
                            Commercial Avenue
                        </button>

                        <button
                            type="button"
                            onClick={handleGpsClick}
                            disabled={detectingGps}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1 ${
                                isGps
                                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                                    : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20'
                            }`}
                        >
                            <Navigation size={12} className={detectingGps ? 'animate-spin' : ''} />
                            {detectingGps ? 'Locating...' : isGps ? 'GPS Active' : 'My GPS'}
                        </button>

                        {latitude && (
                            <button
                                type="button"
                                onClick={clearLocation}
                                className="px-2.5 py-1.5 rounded-full text-xs font-medium text-text-secondary hover:text-text hover:bg-muted"
                                title="Reset location filter"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-3 justify-between md:justify-end">
                    <span className="text-xs font-medium text-text-secondary truncate max-w-xs">
                        Showing closest to: <strong className="text-text font-bold">{locationName}</strong>
                    </span>

                    <Button
                        variant={showMap ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setShowMap(!showMap)}
                        className="rounded-xl flex items-center gap-1.5 text-xs font-bold"
                    >
                        <MapIcon size={14} />
                        {showMap ? 'Hide Map' : 'Free Map'}
                    </Button>
                </div>
            </div>

            {/* Interactive Leaflet Map Drawer / Section */}
            <AnimatePresence>
                {showMap && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-8 overflow-hidden"
                    >
                        <LeafletMap items={mapItems} height="360px" showControls={true} />
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* Desktop Sidebar Filters */}
                <aside className="hidden lg:block w-64 space-y-8">
                    <div className="sticky top-24">
                        <h3 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1">
                            {t('home.categories')}
                        </h3>
                        <div className="space-y-2">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`w-full text-left px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                                    !selectedCategory
                                        ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                        : 'hover:bg-primary/5'
                                }`}
                            >
                                {t('settings.allCategories')}
                            </button>
                            {categoriesData?.results?.map((cat: any) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`w-full text-left px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                                        selectedCategory === cat.id
                                            ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                            : 'hover:bg-primary/5'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <div className="flex-1">
                    <div className="mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-black italic tracking-tighter uppercase">
                                {t('settings.exploreMarket')}
                            </h1>
                            {latitude && (
                                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                                    <Compass size={13} />
                                    Sorted by closest neighborhood distance ({locationName})
                                </p>
                            )}
                        </div>

                        <form onSubmit={handleNormalSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
                            <div className="relative flex-1 md:w-72">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
                                <input
                                    type="text"
                                    placeholder={t('common.search')}
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    className="w-full h-12 rounded-2xl border border-border bg-surface pl-12 pr-9 text-sm font-bold text-text focus:border-primary focus:outline-none transition-all"
                                />
                                {searchInput && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchInput('');
                                            setSubmittedSearch('');
                                            setAiResults(null);
                                            setAiReason(null);
                                            setPage(1);
                                        }}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text"
                                        title="Clear search"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                            <Button
                                type="submit"
                                className="h-12 px-5 rounded-2xl text-xs font-black uppercase tracking-wider shrink-0"
                            >
                                {t('common.search', 'Search')}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="rounded-2xl lg:hidden shrink-0"
                                onClick={() => setIsFilterOpen(true)}
                            >
                                <SlidersHorizontal size={20} />
                            </Button>
                        </form>
                    </div>

                    {/* AI Smart & Visual Search Section ("Describe what you want") */}
                    <div className="mb-8 p-5 sm:p-6 rounded-3xl bg-surface border border-primary/30 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                            <div className="flex items-center gap-2.5">
                                <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h2 className="text-sm sm:text-base font-black tracking-tight text-text">
                                        Describe what you want &amp; get accurate results
                                    </h2>
                                    <p className="text-xs text-text-secondary">
                                        AI vector &amp; image matching (same engine as WhatsApp sourcing)
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <span
                                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                                        isOutOfAiQuota
                                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                            : 'bg-primary/15 text-primary'
                                    }`}
                                >
                                    {aiQuotaLabel}
                                </span>
                                {isOutOfAiQuota && (
                                    <Link
                                        href="/pricing?tab=visual_search"
                                        className="px-3 py-1 rounded-full text-xs font-black uppercase bg-primary text-white hover:bg-primary-dark transition-colors"
                                    >
                                        Upgrade
                                    </Link>
                                )}
                            </div>
                        </div>

                        <form onSubmit={handleAiSmartSearch} className="space-y-3">
                            <textarea
                                rows={2}
                                value={aiDescription}
                                onChange={(e) => setAiDescription(e.target.value)}
                                placeholder="Describe the product, specs, budget, or city (e.g. Black Nike sneakers size 42 under 25,000 XAF in Douala)..."
                                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text placeholder:text-text-secondary focus:border-primary focus:outline-none resize-none"
                            />

                            {aiImagePreview && (
                                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-background border border-border">
                                    <img
                                        src={aiImagePreview}
                                        alt="Reference"
                                        className="h-12 w-12 rounded-xl object-cover"
                                    />
                                    <span className="text-xs font-semibold text-text flex-1 truncate">
                                        {aiImageFile?.name || 'Reference image attached'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={clearAiImage}
                                        className="text-text-secondary hover:text-error p-1"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={handleAiImageChange}
                                        className="hidden"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="rounded-xl text-xs font-bold gap-1.5"
                                    >
                                        <Camera size={15} />
                                        {aiImageFile ? 'Change Image' : 'Add Image (Optional)'}
                                    </Button>
                                </div>

                                <div className="flex items-center gap-2">
                                    {aiResults !== null && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                setAiResults(null);
                                                setAiReason(null);
                                            }}
                                            className="rounded-xl text-xs font-bold"
                                        >
                                            Clear AI Results
                                        </Button>
                                    )}
                                    <Button
                                        type="submit"
                                        disabled={isAiSearching}
                                        className="rounded-xl px-5 h-10 text-xs font-black uppercase tracking-wider gap-2"
                                    >
                                        {isAiSearching ? (
                                            <>
                                                <Loader2 size={15} className="animate-spin" />
                                                Searching...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={15} />
                                                Find Accurate Results
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </form>

                        {aiResults !== null && (
                            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-3 text-xs">
                                <span className="font-bold text-primary">
                                    Showing {aiResults.length} AI Smart Search match{aiResults.length === 1 ? '' : 'es'}
                                    {aiReason ? ` — ${aiReason}` : ''}
                                </span>
                            </div>
                        )}
                    </div>

                    <AnimatePresence>
                        {isLoading || isAiSearching ? (
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                                {[...Array(8)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="aspect-[3/4] animate-pulse rounded-2xl bg-surface border border-border"
                                    />
                                ))}
                            </div>
                        ) : displayedProducts.length === 0 ? (
                            <div className="text-center py-24 bg-surface rounded-[3rem] border border-dashed border-border opacity-50">
                                <p className="text-text-secondary font-black uppercase italic tracking-tighter text-xl">
                                    {t('settings.noProductsMatch')}
                                </p>
                                <Button
                                    variant="ghost"
                                    className="mt-4 font-bold"
                                    onClick={() => {
                                        setSearchInput('');
                                        setSubmittedSearch('');
                                        setAiResults(null);
                                        setAiReason(null);
                                        setSelectedCategory(null);
                                        clearLocation();
                                    }}
                                >
                                    {t('settings.clearFilters')}
                                </Button>
                            </div>
                        ) : (
                            <motion.div layout className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                                {displayedProducts.map((product) => (
                                    <motion.div
                                        layout
                                        key={product.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <ProductCard product={product} />
                                    </motion.div>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Pagination */}
                    {aiResults === null && productsData && productsData.count > 20 && (
                        <div className="mt-12 flex items-center justify-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                disabled={page === 1}
                                onClick={() => {
                                    setPage((p) => p - 1);
                                    window.scrollTo(0, 0);
                                }}
                                className="rounded-xl h-12 w-12"
                            >
                                <ChevronLeft size={20} />
                            </Button>
                            <div className="px-6 h-12 flex items-center justify-center rounded-xl bg-surface border border-border font-black text-sm italic shadow-inner">
                                {page} / {Math.ceil(productsData.count / 20)}
                            </div>
                            <Button
                                variant="outline"
                                size="icon"
                                disabled={page * 20 >= productsData.count}
                                onClick={() => {
                                    setPage((p) => p + 1);
                                    window.scrollTo(0, 0);
                                }}
                                className="rounded-xl h-12 w-12"
                            >
                                <ChevronRight size={20} />
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile Filter Drawer */}
            <AnimatePresence>
                {isFilterOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsFilterOpen(false)}
                            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            className="fixed right-0 top-0 z-[60] h-full w-4/5 max-w-sm bg-surface p-8 shadow-2xl lg:hidden"
                        >
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-black italic tracking-tighter uppercase">
                                    {t('settings.filters')}
                                </h2>
                                <button
                                    onClick={() => setIsFilterOpen(false)}
                                    className="rounded-full bg-background p-2"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-8">
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-4 ml-1 italic">
                                        {t('home.categories')}
                                    </h3>
                                    <div className="flex flex-col gap-2">
                                        <button
                                            onClick={() => {
                                                setSelectedCategory(null);
                                                setIsFilterOpen(false);
                                            }}
                                            className={`w-full text-left px-4 py-4 rounded-xl text-sm font-bold transition-all ${
                                                !selectedCategory
                                                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                                    : 'bg-background hover:bg-primary/5'
                                            }`}
                                        >
                                            {t('settings.allCategories')}
                                        </button>
                                        {categoriesData?.results?.map((cat: any) => (
                                            <button
                                                key={cat.id}
                                                onClick={() => {
                                                    setSelectedCategory(cat.id);
                                                    setIsFilterOpen(false);
                                                }}
                                                className={`w-full text-left px-4 py-4 rounded-xl text-sm font-bold transition-all ${
                                                    selectedCategory === cat.id
                                                        ? 'bg-primary text-white shadow-lg shadow-primary/20'
                                                        : 'bg-background hover:bg-primary/5'
                                                }`}
                                            >
                                                {cat.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </MainLayout>
    );
}

export default function ProductsPage() {
    return (
        <Suspense fallback={<MainLayout><div>Loading Products...</div></MainLayout>}>
            <ProductsContent />
        </Suspense>
    );
}
