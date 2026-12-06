'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
    ShoppingCart,
    Heart,
    Share2,
    MapPin,
    Store,
    ChevronLeft,
    ShieldCheck,
    Truck,
    RefreshCcw,
    Minus,
    Plus,
    MessageCircle,
    Info,
    Star,
    Link as LinkIcon,
    ExternalLink,
} from 'lucide-react';
import { messagingApi } from '@/services/api/messagingApi';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ShopAvatar } from '@/components/common/ShopAvatar';
import { motion } from 'framer-motion';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';
import { formatImageUrl, formatCurrency } from '@/utils/formatters';
import { toast } from 'sonner';
import { buildProductShareText, getProductShareUrl, shareOrCopy } from '@/utils/share';
import { ReviewSection } from '@/components/common/ReviewSection';
import { CreatePaymentLinkModal } from '@/components/shop/CreatePaymentLinkModal';
import { Product } from '@/types';

interface ProductDetailsClientProps {
    product: Product;
}

export function ProductDetailsClient({ product }: ProductDetailsClientProps) {
    const router = useRouter();
    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [paymentLinkModalOpen, setPaymentLinkModalOpen] = useState(false);
    const { addItem } = useCartStore();
    const { isAuthenticated, user } = useAuthStore();

    const isOwner = Boolean(
        user && (
            (product as any)?.seller?.id === user.id ||
            (product as any)?.seller_id === user.id ||
            (product as any)?.seller === user.id ||
            (product as any)?.shop?.owner_id === user.id ||
            (product as any)?.shop?.owner?.id === user.id ||
            (user as any)?.shops?.some((s: any) => String(s.id) === String((product as any)?.shopId || (product as any)?.shop_id || (product as any)?.shop?.id))
        )
    );

    const handleAddToCart = () => {
        if (!isAuthenticated) {
            router.push(`/register?redirect=/products/${product.id}`);
            return;
        }
        if (product) {
            addItem(product, quantity);
        }
    };

    const handleBuyNow = () => {
        if (!isAuthenticated) {
            router.push(`/register?redirect=/products/${product.id}`);
            return;
        }
        if (product) {
            router.push(`/buy/${product.id}`);
        }
    };

    const handleShare = () => {
        if (!product) return;
        const deepLink = getProductShareUrl((product as any).slug || product.id);
        const shareText = buildProductShareText({
            id: product.id,
            slug: (product as any).slug,
            name: product.name,
            price: product.price,
            previousPrice: (product as any).previousPrice,
            location: product.location,
            description: product.description,
        });

        void shareOrCopy({
            title: product.name,
            text: shareText,
            url: deepLink,
            copiedToast: t('common.linkCopied') || 'Details & link copied!',
        });
    };

    const handleContactMerchant = async () => {
        if (!isAuthenticated) {
            router.push(`/register?redirect=/products/${product.id}`);
            return;
        }
        try {
            const convo = await messagingApi.startConversation(String(product.shopId), 'BUYER', true);
            const initialMessage = encodeURIComponent(`[Product #${product.name} (${product.id})] `);
            router.push(`/messages?convo=${convo.id}&initialMessage=${initialMessage}`);
        } catch (error) {
            console.error('Failed to contact merchant', error);
            toast.error('Could not start conversation');
        }
    };

    const isResale = Boolean(product.isResale || product.originalProductId);
    const originalProductId = product.originalProductId;
    const originalProductName = product.originalProductName || 'Original Product';
    const originalProductPrice = product.originalProductPrice;
    const originalShopId = product.originalShopId;
    const originalShopName = product.originalShopName || 'Original Supplier';

    const handleChatWithSupplier = async () => {
        if (!isAuthenticated) {
            router.push(`/register?redirect=/products/${product.id}`);
            return;
        }
        if (!originalShopId) {
            toast.error('Supplier details not available.');
            return;
        }
        try {
            const convo = await messagingApi.startConversation(String(originalShopId), 'BUYER', true);
            const initialMessage = encodeURIComponent(`[Product #${originalProductName} (${originalProductId})] `);
            router.push(`/messages?convo=${convo.id}&initialMessage=${initialMessage}`);
        } catch (error) {
            console.error('Failed to contact supplier', error);
            toast.error('Could not start conversation with supplier');
        }
    };

    return (
        <MainLayout>
            <button
                onClick={() => router.back()}
                className="mb-6 flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-primary transition-colors"
            >
                <ChevronLeft size={20} /> {t('common.back')}
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                {/* Product Image */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="relative aspect-square rounded-[2.5rem] overflow-hidden bg-surface border border-border group"
                >
                    <img
                        src={formatImageUrl(product.images)}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute top-6 right-6 flex flex-col gap-3">
                        <button className="rounded-full bg-white/90 p-3 text-text-secondary shadow-lg backdrop-blur-md transition-colors hover:text-error dark:bg-black/50">
                            <Heart size={20} />
                        </button>
                        <button
                            onClick={handleShare}
                            className="rounded-full bg-white/90 p-3 text-text-secondary shadow-lg backdrop-blur-md transition-colors hover:text-primary dark:bg-black/50"
                        >
                            <Share2 size={20} />
                        </button>
                    </div>
                    {product.discount && (
                        <Badge variant="error" className="absolute top-6 left-6 text-sm px-4 py-1.5 shadow-lg">
                            -{product.discount}% {t('settings.off')}
                        </Badge>
                    )}
                </motion.div>

                {/* Product Info */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex flex-col h-full"
                >
                    <div className="mb-2 flex items-center gap-3">
                        <Badge variant="primary" className="rounded-lg">{product.category}</Badge>
                        {product.quantity > 0 ? (
                            <Badge variant="success" className="rounded-lg">{t('product.inStock')}</Badge>
                        ) : (
                            <Badge variant="error" className="rounded-lg">{t('product.outOfStock')}</Badge>
                        )}
                    </div>

                    <h1 className="text-3xl lg:text-5xl font-black tracking-tight mb-4">{product.name}</h1>

                    <div className="flex items-center gap-4 mb-6">
                        <div className="flex items-center gap-1 text-warning">
                            <Star size={20} className="fill-warning" />
                            <span className="text-lg font-black">{product.average_rating?.toFixed(1) || '0.0'}</span>
                        </div>
                        <span className="text-sm font-bold text-text-secondary">({product.review_count || 0} {t('settings.reviews')})</span>
                    </div>

                    <div className="flex items-center justify-between mb-6 p-4 rounded-2xl bg-surface border border-border">
                        <div className="flex items-center gap-3">
                            <ShopAvatar
                                name={product.shopName}
                                image={(product as any).shop_image || (product as any).shopImage || (product as any).shop?.image}
                                size="sm"
                                roundedClassName="rounded-xl"
                            />
                            <div>
                                <p className="text-xs text-text-secondary leading-none mb-1">{t('settings.soldBy')}</p>
                                <Link href={`/shops/${product.shopId}`} className="text-sm font-bold hover:text-primary transition-colors">
                                    {product.shopName}
                                </Link>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" className="rounded-xl h-10 gap-2" onClick={handleContactMerchant}>
                            <MessageCircle size={16} />
                            {t('settings.chat')}
                        </Button>
                    </div>

                    <div className="flex items-baseline gap-4 mb-8 p-6 rounded-3xl bg-primary/5 border border-primary/10">
                        <span className="text-4xl font-black text-primary italic">
                            {formatCurrency(product.price)}
                        </span>
                        {product.previousPrice && (
                            <span className="text-lg text-text-secondary line-through font-medium">
                                {formatCurrency(product.previousPrice)}
                            </span>
                        )}
                    </div>

                    <div className="space-y-6 mb-8">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest text-text-secondary mb-3 ml-1">
                                {t('product.description')}
                            </h3>
                            <p className="text-text-secondary leading-relaxed text-sm lg:text-base">
                                {product.description || t('product.noDescription')}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-6 border-y border-border py-6">
                            <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
                                <MapPin size={16} className="text-primary" />
                                {product.location}
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
                                <ShieldCheck size={16} className="text-primary" />
                                {t('settings.verifiedSellerBadge')}
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold text-text-secondary">
                                <Truck size={16} className="text-primary" />
                                {t('settings.nextDayDelivery')}
                            </div>
                        </div>
                    </div>

                    {isResale && Boolean(originalProductId) && isOwner && (
                        <div className="p-4 rounded-2xl bg-surface border border-primary/20 space-y-3 mb-6">
                            <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold">
                                    <RefreshCcw size={13} />
                                    Resold Product
                                </span>
                                {originalProductPrice != null && (
                                    <span className="text-xs text-text-secondary font-medium">
                                        Supplier price: <strong className="text-foreground font-bold">{formatCurrency(originalProductPrice)}</strong>
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-text-secondary text-xs">Source: <strong className="text-foreground">{originalShopName}</strong></span>
                                <Link
                                    href={`/products/${originalProductId}`}
                                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                                >
                                    View Original Product <ExternalLink size={12} />
                                </Link>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full text-xs font-bold rounded-xl border-primary text-primary hover:bg-primary/10"
                                onClick={handleChatWithSupplier}
                            >
                                <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                                Chat with Original Supplier
                            </Button>
                        </div>
                    )}

                    <div className="space-y-6 mt-auto">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center rounded-2xl border border-border overflow-hidden bg-background h-14">
                                <button
                                    onClick={() => setQuantity(Math.max(product.minQuantity, quantity - 1))}
                                    className="px-4 hover:bg-surface transition-colors disabled:opacity-30"
                                    disabled={quantity <= product.minQuantity}
                                >
                                    <Minus size={18} />
                                </button>
                                <div className="w-12 text-center font-black text-lg">{quantity}</div>
                                <button
                                    onClick={() => setQuantity(Math.min(product.quantity, quantity + 1))}
                                    className="px-4 hover:bg-surface transition-colors disabled:opacity-30"
                                    disabled={quantity >= product.quantity}
                                >
                                    <Plus size={18} />
                                </button>
                            </div>
                            <p className="text-xs font-bold text-text-secondary italic">
                                {product.minQuantity} {t('settings.unitMin')}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
                            <Button
                                size="lg"
                                className="rounded-[1.25rem] h-16 text-md font-black shadow-lg shadow-primary/20"
                                onClick={handleAddToCart}
                            >
                                <ShoppingCart className="mr-2 h-5 w-5" />
                                {t('product.addToCart')}
                            </Button>
                            <Button
                                variant="secondary"
                                size="lg"
                                className="rounded-[1.25rem] h-16 text-md font-black italic shadow-lg"
                                onClick={handleBuyNow}
                            >
                                {isAuthenticated ? t('product.buyNow') : (t('auth.loginToBuy') || 'Login to buy')}
                            </Button>
                        </div>

                        <div className="flex gap-4">
                            <Button variant="outline" size="lg" className="flex-1 rounded-[1.25rem] h-14 text-sm font-bold" onClick={handleContactMerchant}>
                                <MessageCircle className="mr-2 h-4 w-4" />
                                {t('shop.messageShop')}
                            </Button>
                            {isAuthenticated && product.allowReselling && (
                                <Button variant="outline" size="lg" className="flex-1 rounded-[1.25rem] h-14 text-sm font-bold border-dashed border-primary/50 text-primary hover:bg-primary/5">
                                    <RefreshCcw className="mr-2 h-4 w-4" />
                                    {t('product.resell')}
                                </Button>
                            )}
                            {isAuthenticated && (user?.has_shop || user?.role === 'seller') && (
                                <Button
                                    variant="outline"
                                    size="lg"
                                    className="rounded-[1.25rem] h-14 text-sm font-bold border-primary text-primary hover:bg-primary/10"
                                    onClick={() => setPaymentLinkModalOpen(true)}
                                >
                                    <LinkIcon className="mr-2 h-4 w-4" />
                                    Payment Link
                                </Button>
                            )}
                        </div>

                        {product && (
                            <CreatePaymentLinkModal
                                isOpen={paymentLinkModalOpen}
                                onClose={() => setPaymentLinkModalOpen(false)}
                                product={product}
                            />
                        )}

                        <div className="pt-8 border-t border-border mt-8">
                            <h3 className="text-sm font-black uppercase tracking-widest text-text-secondary mb-4 flex items-center gap-2">
                                <Info size={16} />
                                {t('settings.aboutMerchant')}
                            </h3>
                            <p className="text-sm text-text-secondary leading-relaxed mb-4 italic">
                                {t('settings.verifiedOnKash', { name: product.shopName, year: new Date(product.createdAt).getFullYear() })}
                                {t('settings.merchantExpertise', { category: product.category.toLowerCase() })}
                            </p>
                            <div className="flex gap-4">
                                <Button variant="ghost" size="sm" className="text-xs text-text-secondary hover:text-error h-8 px-0" onClick={() => router.push(`/report?type=product&id=${product.id}`)}>
                                    {t('settings.reportItem')}
                                </Button>
                                <Button variant="ghost" size="sm" className="text-xs text-text-secondary hover:text-primary h-8 px-0" onClick={() => router.push(`/help`)}>
                                    {t('settings.requestHelp')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Trust Badges */}
            <section className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8">
                <Card className="flex items-center gap-6 p-8 rounded-[2rem]">
                    <div className="h-16 w-16 min-w-[4rem] rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                        <ShieldCheck size={32} />
                    </div>
                    <div>
                        <h4 className="font-black text-lg mb-1">{t('settings.purchaseProtection')}</h4>
                        <p className="text-xs text-text-secondary leading-relaxed">{t('settings.purchaseProtectionDesc')}</p>
                    </div>
                </Card>
                <Card className="flex items-center gap-6 p-8 rounded-[2rem]">
                    <div className="h-16 w-16 min-w-[4rem] rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                        <Truck size={32} />
                    </div>
                    <div>
                        <h4 className="font-black text-lg mb-1">{t('settings.insuredShipping')}</h4>
                        <p className="text-xs text-text-secondary leading-relaxed">{t('settings.insuredShippingDesc')}</p>
                    </div>
                </Card>
                <Card className="flex items-center gap-6 p-8 rounded-[2rem]">
                    <div className="h-16 w-16 min-w-[4rem] rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                        <RefreshCcw size={32} />
                    </div>
                    <div>
                        <h4 className="font-black text-lg mb-1">{t('settings.easyExchanges')}</h4>
                        <p className="text-xs text-text-secondary leading-relaxed">{t('settings.easyExchangesDesc')}</p>
                    </div>
                </Card>
            </section>

            {/* Reviews Section */}
            <section className="mt-24 border-t border-border pt-24 mb-24">
                <ReviewSection productId={product.id} isOwner={isOwner} />
            </section>
        </MainLayout>
    );
}
