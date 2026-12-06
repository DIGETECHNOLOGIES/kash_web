'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shopApi } from '@/services/api/shopApi';
import { productApi } from '@/services/api/productApi';
import { orderApi } from '@/services/api/orderApi';
import { useAuthStore } from '@/store/authStore';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { ProductCard } from '@/components/common/ProductCard';
import {
    Store,
    BarChart3,
    ChevronLeft,
    ShieldCheck,
    Plus,
    Package,
    Settings,
    Camera,
    Upload,
    CheckCircle2,
    Trash2,
    Edit3,
    MapPin,
    MessageSquare,
    ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { buildShopShareText, getShopShareUrl, shareOrCopy } from '@/utils/share';
import { Share2 } from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';

const WhatsAppIcon = ({ size = 20, className }: { size?: number, className?: string }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
    >
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.03-1.25-.75-.67-1.26-1.5-1.41-1.75-.15-.25-.02-.39.11-.51.11-.11.25-.29.37-.44.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.24.9 2.44 1.03 2.61.13.17 1.77 2.7 4.29 3.78.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.07-.11-.23-.17-.48-.3" />
    </svg>
);

const shopSchema = yup.object().shape({
    name: yup.string().required('Shop name is required'),
    location: yup.string().required('Location is required'),
    region: yup.string().required('Region is required'),
    ownerPhone: yup.string().required('Phone number is required'),
    whatsappNumber: yup.string().required('WhatsApp number is required'),
    description: yup.string(),
    referral_code: yup.string(),
});

export default function ShopManagePage() {
    const { t } = useTranslation();
    const router = useRouter();
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [isRegistering, setIsRegistering] = useState(true);
    const [gpsCoords, setGpsCoords] = useState<{ latitude: number; longitude: number } | null>(null);
    const [locatingGps, setLocatingGps] = useState(false);
    const [files, setFiles] = useState<{ [key: string]: File | null }>({
        idFront: null,
        idBack: null,
        owner: null,
        shop: null,
    });

    const handleCaptureGps = () => {
        if (typeof window === 'undefined' || !navigator.geolocation) {
            toast.error('Geolocation is not supported by your browser.');
            return;
        }
        setLocatingGps(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGpsCoords({
                    latitude: Number(pos.coords.latitude.toFixed(6)),
                    longitude: Number(pos.coords.longitude.toFixed(6)),
                });
                setLocatingGps(false);
                toast.success(`GPS pinned: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
            },
            () => {
                setLocatingGps(false);
                toast.error('Could not get your GPS location. Please allow browser location access.');
            },
            { enableHighAccuracy: true, timeout: 12000 }
        );
    };

    React.useEffect(() => {
        if (user) {
            setIsRegistering(!user.has_shop);
        }
    }, [user]);

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(shopSchema),
    });

    const { data: userShop } = useQuery({
        queryKey: ['user-shop'],
        queryFn: () => shopApi.userShop(),
    });

    const { data: shopProducts = [] } = useQuery({
        queryKey: ['products', 'shop', userShop?.id],
        queryFn: async () => {
            const productsRes = await productApi.listProducts({ shop: Number(userShop?.id) });
            return productsRes.results || [];
        },
        enabled: !!userShop?.id,
    });

    const { data: shopOrders = [] } = useQuery({
        queryKey: ['orders', 'seller'],
        queryFn: async () => {
            const ordersRes = await orderApi.getSellerOrders();
            return ordersRes.results || [];
        },
        enabled: !!userShop?.id,
    });

    const { data: shopAnalytics } = useQuery({
        queryKey: ['shop-analytics'],
        queryFn: () => shopApi.getShopAnalytics('all'),
        enabled: !!userShop?.id,
    });

    const createMutation = useMutation({
        mutationFn: (data: any) => shopApi.createShop(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['me'] });
            setIsRegistering(false);
        },
    });

    const deleteProductMutation = useMutation({
        mutationFn: (productId: string | number) => productApi.deleteProduct(productId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products', 'shop', userShop?.id] });
            toast.success(t('shop.productDeleted') || 'Product deleted successfully');
        },
        onError: () => {
            toast.error(t('common.error') || 'Failed to delete product');
        }
    });

    const handleEditProduct = (product: any) => {
        router.push(`/profile/shop/edit-product/${product.id}`);
    };

    const handleDeleteProduct = (product: any) => {
        if (window.confirm("Are you sure you want to delete this product?")) {
            deleteProductMutation.mutate(product.id);
        }
    };

    const handleShareShop = () => {
        if (!userShop) return;
        const deepLink = getShopShareUrl((userShop as any).slug || userShop.id);
        const shareText = buildShopShareText({
            id: userShop.id,
            slug: (userShop as any).slug,
            name: userShop.name,
            location: userShop.location,
            region: userShop.region,
        });

        void shareOrCopy({
            title: userShop.name,
            text: shareText,
            url: deepLink,
            copiedToast: t('common.linkCopied') || 'Shop details copied!',
        });
    };


    const handleFileChange = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            setFiles({ ...files, [key]: e.target.files[0] });
        }
    };

    const onSubmit = (data: any) => {
        if (!files.idFront || !files.idBack || !files.owner) {
            toast.error(t('shop.missingImages') || 'Please upload all required verification documents (ID front/back and owner photo).');
            return;
        }

        const formData = {
            ...data,
            phone_number: data.ownerPhone,
            description: data.description || data.location, // Fallback like mobile
            id_card_front: files.idFront,
            id_card_back: files.idBack,
            owner_image: files.owner,
            shop_images: files.shop,
            address: data.location,
            email: user?.email || '',
            ...(gpsCoords ? { latitude: gpsCoords.latitude.toFixed(6), longitude: gpsCoords.longitude.toFixed(6) } : {}),
        };
        // Referral feature temporarily disabled
        // if (data.referral_code && typeof data.referral_code === 'string' && data.referral_code.trim()) {
        //     formData.referral_code = data.referral_code.trim();
        // }
        createMutation.mutate(formData);
    };

    if (isRegistering) {
        return (
            <MainLayout>
                <div className="max-w-4xl mx-auto pb-20">
                    <button onClick={() => router.back()} className="mb-12 flex items-center gap-2 text-sm font-black uppercase tracking-widest text-text-secondary hover:text-primary transition-colors">
                        <ChevronLeft size={20} /> {t('common.back')}
                    </button>

                    <header className="mb-12 text-center">
                        <div className="h-20 w-20 rounded-[1.5rem] bg-primary/10 flex items-center justify-center text-primary mx-auto mb-6">
                            <Store size={40} />
                        </div>
                        <h1 className="text-4xl font-black italic tracking-tighter uppercase mb-2">Create <span className="text-primary underline decoration-primary/30">Your Shop</span></h1>
                        <p className="text-text-secondary">Join Camille&apos;s elite sellers and start your professional business today.</p>
                    </header>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                        <Card className="p-8 md:p-12 rounded-[3rem] border-none shadow-2xl">
                            <h3 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-8 italic">Basic Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Shop Name</label>
                                    <input {...register('name')} placeholder="The Elite Store" className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic" />
                                    {errors.name && <p className="text-[10px] text-error font-bold mt-1 ml-1">{errors.name.message as string}</p>}
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Shop Location</label>
                                    <input {...register('location')} placeholder="Example: Akwa, Blvd de la Liberté" className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic" />
                                    {errors.location && <p className="text-[10px] text-error font-bold mt-1 ml-1">{errors.location.message as string}</p>}
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Region</label>
                                    <select {...register('region')} className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic">
                                        <option value="">Select Region</option>
                                        <option value="AD">Adamawa</option>
                                        <option value="CE">Centre</option>
                                        <option value="E">East</option>
                                        <option value="FN">Far-North</option>
                                        <option value="LT">Littoral</option>
                                        <option value="NW">North-West</option>
                                        <option value="N">North</option>
                                        <option value="W">West</option>
                                        <option value="S">South</option>
                                        <option value="SW">South-West</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Business Phone</label>
                                    <input {...register('ownerPhone')} placeholder="677 000 000" className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic" />
                                    {errors.ownerPhone && <p className="text-[10px] text-error font-bold mt-1 ml-1">{errors.ownerPhone.message as string}</p>}
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Business WhatsApp</label>
                                    <input {...register('whatsappNumber')} placeholder="677 000 000" className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic" />
                                    {errors.whatsappNumber && <p className="text-[10px] text-error font-bold mt-1 ml-1">{errors.whatsappNumber.message as string}</p>}
                                </div>
                                {/* Referral feature temporarily disabled
                                {!user?.referredBy && (
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Referral Code (Optional)</label>
                                        <input {...register('referral_code')} placeholder="Referrer phone number" className="w-full h-14 rounded-2xl bg-background border border-border px-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic" />
                                    </div>
                                )}
                                */}
                            </div>
                            <div className="mt-8 p-4 rounded-2xl border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-widest text-foreground">Store GPS Coordinates</p>
                                    <p className="text-xs text-text-secondary mt-1">
                                        {gpsCoords
                                            ? `Pinned: ${gpsCoords.latitude.toFixed(5)}, ${gpsCoords.longitude.toFixed(5)}`
                                            : 'Pin your store location while at your shop so nearby buyers see accurate distances.'}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleCaptureGps}
                                    disabled={locatingGps}
                                    className="rounded-xl shrink-0 text-xs font-black uppercase"
                                >
                                    <MapPin size={15} className="mr-2" />
                                    {locatingGps ? 'Locating…' : gpsCoords ? 'Update GPS' : 'Use Current GPS'}
                                </Button>
                            </div>
                            <div className="mt-8 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary ml-1">Shop Description</label>
                                <textarea {...register('description')} placeholder="Tell us about your shop..." className="w-full h-32 rounded-2xl bg-background border border-border p-6 text-sm focus:border-primary focus:outline-none transition-all font-bold italic resize-none" />
                            </div>
                        </Card>

                        <Card className="p-8 md:p-12 rounded-[3rem] border-none shadow-2xl overflow-hidden relative">
                            <div className="absolute top-0 right-0 h-full w-2 bg-primary/20" />
                            <h3 className="text-xs font-black uppercase tracking-widest text-text-secondary mb-8 italic">Verification Documents</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {[
                                    { key: 'idFront', label: 'ID Front', icon: ShieldCheck },
                                    { key: 'idBack', label: 'ID Back', icon: ShieldCheck },
                                    { key: 'owner', label: 'Owner Photo', icon: Camera },
                                    { key: 'shop', label: 'Store Front', icon: Upload }
                                ].map((item) => (
                                    <div key={item.key} className="space-y-3">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-text-secondary block text-center italic">{item.label}</label>
                                        <div className="relative group">
                                            <div className={`aspect-[4/3] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all cursor-pointer ${files[item.key] ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                                                {files[item.key] ? (
                                                    <div className="flex flex-col items-center gap-2">
                                                        <CheckCircle2 size={32} className="text-primary" />
                                                        <span className="text-[10px] font-bold text-primary truncate max-w-[100px]">{files[item.key]!.name}</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <item.icon size={32} className="text-text-secondary group-hover:text-primary transition-colors" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary">Upload</span>
                                                    </>
                                                )}
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                                onChange={(e) => handleFileChange(item.key, e)}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <div className="flex items-center gap-4 bg-primary/5 p-6 rounded-3xl border border-primary/10">
                            <ShieldCheck className="text-primary shrink-0" size={24} />
                            <p className="text-[10px] font-bold text-text-secondary leading-relaxed uppercase italic">
                                By submitting, you agree to Camille&apos;s Merchant Terms. Your shop will be manually reviewed within 24-48 hours.
                                <br /><strong className="text-primary">KASH Marketplace protects your business with enterprise-grade security.</strong>
                            </p>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-16 rounded-2xl text-md font-black uppercase italic shadow-2xl shadow-primary/20 group"
                            isLoading={createMutation.isPending}
                        >
                            Launch My Enterprise
                            <CheckCircle2 className="ml-2 h-5 w-5 transition-transform group-hover:scale-110" />
                        </Button>
                    </form>
                </div>
            </MainLayout>
        );
    }

    // Dashboard View (if user has shop)
    return (
        <MainLayout>
            <div className="max-w-6xl mx-auto pb-20">
                <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
                    <div className="flex items-center gap-6">
                        <div className="h-20 w-20 rounded-[1.5rem] bg-secondary flex items-center justify-center text-primary shadow-2xl ring-4 ring-background">
                            <Store size={40} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <h1 className="text-3xl font-black italic tracking-tighter uppercase italic">Elite Dashboard</h1>
                                <Badge className="bg-success/20 text-success border-none italic font-black uppercase text-[10px]">Verified Store</Badge>
                            </div>
                            <p className="text-text-secondary font-medium uppercase text-[10px] tracking-[0.2em] italic">Manage your marketplace empire</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button
                            onClick={() => router.push('/dashboard/whatsapp-assistant')}
                            className="rounded-2xl h-12 font-black uppercase italic text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/20 border border-emerald-500/20"
                        >
                            <WhatsAppIcon size={18} className="mr-2" /> WhatsApp Assistant
                        </Button>
                        <Button onClick={handleShareShop} variant="outline" className="rounded-2xl h-12 border-border/60 font-black uppercase italic text-xs bg-primary/10 text-primary border-primary/20">
                            <Share2 size={18} className="mr-2" /> Share Shop
                        </Button>
                        <Button onClick={() => router.push('/profile/shop/settings')} variant="outline" className="rounded-2xl h-12 border-border/60 font-black uppercase italic text-xs">
                            <Settings size={18} className="mr-2" /> Shop Settings
                        </Button>
                        <Button onClick={() => router.push('/profile/shop/add-product')} className="rounded-2xl h-12 font-black uppercase italic text-xs shadow-xl shadow-primary/20">
                            <Plus size={18} className="mr-2" /> Add Product
                        </Button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {[
                        { label: 'Total Revenue', value: `${Number(shopAnalytics?.all_time_revenue || userShop?.revenue || 0).toLocaleString()} F`, icon: BarChart3, color: 'text-success', bg: 'bg-success/10' },
                        { label: 'Active Orders', value: shopOrders.length, icon: Package, color: 'text-info', bg: 'bg-info/10' },
                        { label: 'Total Products', value: userShop?.totalProducts || shopProducts.length, icon: Store, color: 'text-primary', bg: 'bg-primary/10' },
                        { label: 'Customer Rating', value: userShop?.average_rating?.toFixed(1) || '0.0', icon: CheckCircle2, color: 'text-warning', bg: 'bg-warning/10' },
                    ].map((stat, i) => (
                        <Card key={i} className="p-8 rounded-[2.5rem] shadow-sm flex flex-col items-center text-center group hover:shadow-xl transition-all duration-500 border-none">
                            <div className={`h-16 w-16 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center mb-6 shadow-inner ring-1 ring-white/20 transition-transform group-hover:scale-110`}>
                                <stat.icon size={32} />
                            </div>
                            <span className="text-2xl font-black italic tracking-tighter mb-1">{stat.value}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-text-secondary">{stat.label}</span>
                        </Card>
                    ))}
                </div>

                {/* WhatsApp AI Store Assistant Banner */}
                <div
                    onClick={() => router.push('/dashboard/whatsapp-assistant')}
                    className="cursor-pointer mb-12 p-6 sm:p-8 rounded-[2.5rem] bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-surface border border-emerald-500/30 hover:border-emerald-500/60 transition-all duration-300 group flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg shadow-emerald-500/5 hover:shadow-2xl hover:shadow-emerald-500/10"
                >
                    <div className="flex items-center gap-5">
                        <div className="h-16 w-16 rounded-[1.5rem] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <WhatsAppIcon size={34} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-xl font-black italic uppercase tracking-tight text-foreground">
                                    {t('whatsappAssistant.storeBannerTitle', 'WhatsApp AI Store Assistant')}
                                </h3>
                                <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-none font-black uppercase text-[10px]">
                                    AI Powered
                                </Badge>
                            </div>
                            <p className="text-xs text-text-secondary font-medium max-w-xl leading-relaxed">
                                {t('whatsappAssistant.storeBannerSubtitle', 'Add products, update stock and prices, and manage orders directly via WhatsApp.')}
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={(e) => {
                            e.stopPropagation();
                            router.push('/dashboard/whatsapp-assistant');
                        }}
                        className="rounded-2xl h-12 px-6 font-black uppercase italic text-xs bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 shadow-lg shadow-emerald-600/25"
                    >
                        Configure Assistant
                        <ChevronRight size={16} className="ml-2 transition-transform group-hover:translate-x-1" />
                    </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Orders */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black italic tracking-tighter uppercase">Recent <span className="text-primary underline decoration-primary/30">Orders</span></h2>
                            <Button variant="ghost" className="text-xs font-black uppercase tracking-widest text-primary">View All Details</Button>
                        </div>

                        <div className="space-y-4">
                            {shopOrders.length > 0 ? (
                                shopOrders.slice(0, 5).map((order) => (
                                    <Card key={order.id} className="p-6 rounded-[2rem] border-border/40 shadow-sm hover:border-primary/30 transition-all group cursor-pointer hover:shadow-lg">
                                        <div className="flex items-center gap-6">
                                            <div className="h-14 w-14 rounded-2xl bg-background flex items-center justify-center text-text-secondary border border-border/60">
                                                <Package size={24} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center mb-1">
                                                    <h4 className="font-bold text-sm uppercase tracking-tight italic">Order #{order.order_code}</h4>
                                                    <Badge variant="info" className="text-[8px] italic font-black">{order.status}</Badge>
                                                </div>
                                                <div className="flex items-center gap-4 text-[10px] font-bold text-text-secondary uppercase">
                                                    <span>{order.quantity} item(s)</span>
                                                    <span className="h-1 w-1 rounded-full bg-border" />
                                                    <span className="text-primary font-black italic">{Number(order.totalAmount).toLocaleString()} FCFA</span>
                                                </div>
                                            </div>
                                            <Button variant="ghost" size="icon" className="rounded-xl"><MessageSquare size={18} /></Button>
                                        </div>
                                    </Card>
                                ))
                            ) : (
                                <div className="text-center py-12 bg-background rounded-3xl border border-dashed border-border text-text-secondary">
                                    <Package size={48} className="mx-auto mb-4 opacity-50" />
                                    <p className="text-sm font-bold uppercase tracking-widest italic">No orders yet</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="space-y-8">
                        <h2 className="text-2xl font-black italic tracking-tighter uppercase italic">Quick <span className="text-primary underline decoration-primary/30">Manage</span></h2>
                        <Card className="p-8 rounded-[2.5rem] bg-secondary text-white relative overflow-hidden shadow-2xl border-none">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-primary rounded-full blur-[80px] opacity-20" />
                            <div className="space-y-6 relative z-10">
                                <Button className="w-full h-14 rounded-2xl font-black uppercase italic shadow-lg shadow-primary/20 bg-primary">
                                    Inventory Review
                                </Button>
                                <Button variant="outline" className="w-full h-14 rounded-2xl font-black uppercase italic border-white/20 text-white hover:bg-white/10">
                                    Analytics Hub
                                </Button>
                                <div className="pt-6 border-t border-white/10 text-center">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">KASH BUSINESS SUITE 2.0</p>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>

                {/* Shop Products */}
                <section className="mt-16">
                    <div className="flex items-center justify-between mb-8">
                        <h2 className="text-2xl font-black italic tracking-tighter uppercase">{t('settings.merchantCatalog')}</h2>
                        <Badge variant="outline" className="px-4 py-1.5 rounded-xl uppercase font-black italic">{shopProducts.length} {t('home.products')}</Badge>
                    </div>

                    {shopProducts.length === 0 ? (
                        <div className="text-center py-20 bg-background rounded-[3rem] border border-dashed border-border/60">
                            <Store size={48} className="mx-auto mb-4 text-text-secondary opacity-50" />
                            <p className="text-text-secondary uppercase tracking-widest font-black italic mb-4">Your store is empty.</p>
                            <Button onClick={() => router.push('/profile/shop/add-product')} variant="outline" className="rounded-2xl border-border/60 text-text">
                                <Plus size={18} className="mr-2" /> Add Your First Product
                            </Button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                            {shopProducts.map((product: any) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    isOwnerMode={true}
                                    onEdit={handleEditProduct}
                                    onDelete={handleDeleteProduct}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </MainLayout>
    );
}
