import React, { useState, useEffect, useRef } from 'react'
import Scene, { sprayPsst } from './Scene'
import { CheckCircle, ShieldCheck, Zap, Lock, Mail } from 'lucide-react'
import { motion } from 'framer-motion'
import HCaptcha from '@hcaptcha/react-hcaptcha'

// Custom FadeIn component for reusable animations
const FadeIn = ({ children, delay = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay }}
        >
            {children}
        </motion.div>
    );
};

// ── Fresh Fits gallery ────────────────────────────────────────────
// All nine footwear blocks show at once in a 3x3 grid. The block under the
// pointer grows over its neighbours and plays its clip; clicking (or
// Enter/Space) opens it enlarged and centred in a lightbox with its clip,
// prev/next arrows and Esc/backdrop to close. Phones have no hover, so there a
// tap goes straight to the lightbox. Clips only download once they first play.
const GALLERY_TILES = [
    { title: "Gym Shoes", image: "lsdp_gym_lift_orange.jpg", clip: "lsdp_gym_lift_orange.mp4" },
    { title: "Dress Shoes", image: "lsdp_office_shoes_clean.jpg", clip: "lsdp_office_shoes.mp4" },
    { title: "Hiking Boots", image: "lsdp_hiking_dog.jpg", clip: "lsdp_hiking_dog.mp4" },
    { title: "House Slippers", image: "lsdp_slippers_armchairs.jpg", clip: "lsdp_slippers_armchairs.mp4" },
    { title: "Kids Shoes", image: "lsdp_kids_playground.jpg", clip: "lsdp_kids_onplayground.mp4" },
    // autoLoop: plays its kickflip on its own (small, un-hovered, and on phones)
    // whenever the block is on screen — Carol asked for this 2026-11-28.
    { title: "Skate Shoes", image: "lsdp_skate_shoes_clean.jpg", clip: "lsdp_skate_kickflip.mp4", autoLoop: true },
    { title: "Winter Boots", image: "lsdp_winter_building.jpg", clip: "lsdp_winter_snowman_face.mp4" },
    { title: "Motorcycle Boots", image: "lsdp_moto_ponytail.jpg", clip: "lsdp_moto_ponytail.mp4" },
    { title: "Jogging Shoes", image: "lsdp_jogging_lane.jpg", clip: "lsdp_jogging_lane.mp4" },
];

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// One block in the grid.
const GalleryTile = ({ title, image, clip, autoLoop, onOpen }) => {
    const videoRef = useRef(null);
    const tileRef = useRef(null);
    const [playing, setPlaying] = useState(false);

    // Auto-looping tiles play whenever they're on screen and pause off screen.
    useEffect(() => {
        if (!autoLoop || !clip || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
        const v = videoRef.current, el = tileRef.current;
        if (!v || !el) return;
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) v.play().catch(() => {});
            else v.pause();
        }, { threshold: 0.25 });
        io.observe(el);
        return () => io.disconnect();
    }, [autoLoop, clip]);

    const start = () => {
        if (autoLoop) return; // already playing on its own
        if (!videoRef.current || prefersReducedMotion() || window.matchMedia('(hover: none)').matches) return;
        videoRef.current.play().catch(() => {});
    };
    const stop = () => {
        if (autoLoop) return; // keep looping when the mouse leaves
        if (!videoRef.current) return;
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        setPlaying(false);
    };
    const open = () => { stop(); onOpen(); };

    return (
        <div
            ref={tileRef}
            className="gallery-item glass-card"
            role="button"
            tabIndex={0}
            aria-label={`Enlarge ${title}`}
            onClick={open}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
            onMouseEnter={start}
            onMouseLeave={stop}
            onFocus={start}
            onBlur={stop}
        >
            <h3 className="gallery-title">{title}</h3>
            <div className="gallery-media">
                <img src={`/assets/${image}`} alt={title} loading="lazy" draggable="false" />
                {clip && (
                    <video
                        ref={videoRef}
                        className={playing ? 'is-playing' : ''}
                        src={`/assets/video/${clip}`}
                        muted
                        loop
                        playsInline
                        preload="none"
                        aria-hidden="true"
                        onPlaying={() => setPlaying(true)}
                    />
                )}
            </div>
        </div>
    );
};

// The enlarged, centred view. Arrow keys / buttons step through all nine.
const GalleryLightbox = ({ index, onClose, onStep }) => {
    const tile = GALLERY_TILES[index];
    const closeRef = useRef(null);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowRight') onStep(1);
            else if (e.key === 'ArrowLeft') onStep(-1);
        };
        document.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden'; // no page scroll behind the lightbox
        const prevFocus = document.activeElement;
        closeRef.current?.focus();
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
            prevFocus?.focus?.({ preventScroll: true });
        };
    }, [onClose, onStep]);

    return (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={tile.title} onClick={onClose}>
            <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
                <button ref={closeRef} className="lightbox-close" onClick={onClose} aria-label="Close">×</button>
                <h3 className="gallery-title lightbox-title">{tile.title}</h3>
                <div className="lightbox-media">
                    {tile.clip && !prefersReducedMotion() ? (
                        <video
                            key={tile.clip}
                            src={`/assets/video/${tile.clip}`}
                            poster={`/assets/${tile.image}`}
                            autoPlay
                            muted
                            loop
                            playsInline
                            aria-label={tile.title}
                        />
                    ) : (
                        <img src={`/assets/${tile.image}`} alt={tile.title} />
                    )}
                </div>
                <button className="lightbox-nav lightbox-prev" onClick={() => onStep(-1)} aria-label="Previous">‹</button>
                <button className="lightbox-nav lightbox-next" onClick={() => onStep(1)} aria-label="Next">›</button>
                <p className="lightbox-count">{index + 1} / {GALLERY_TILES.length}</p>
            </div>
        </div>
    );
};

// The grid of nine plus the lightbox for whichever block was clicked.
const GalleryGrid = () => {
    const [open, setOpen] = useState(null);
    const close = React.useCallback(() => setOpen(null), []);
    const step = React.useCallback(
        (d) => setOpen((i) => (i + d + GALLERY_TILES.length) % GALLERY_TILES.length),
        []
    );

    return (
        <>
            <div className="gallery-grid">
                {GALLERY_TILES.map((tile, i) => (
                    <GalleryTile key={tile.title} {...tile} onOpen={() => setOpen(i)} />
                ))}
            </div>
            {open !== null && <GalleryLightbox index={open} onClose={close} onStep={step} />}
        </>
    );
};

// ── Store config ──────────────────────────────────────────────────
const CLOVER_CHECKOUT_WORKER = 'https://lashoedepeugh-checkout.lashoedepeugh.workers.dev';
const ASSURANCE_CARD_URL = 'https://produs-ccs-assurancecard-service.sgsonline.net/assurancecard/be8e7fbc4499573ff31aefd66804accf2201af850b432cbe2ec26a817d27c314/assurancecard';
// Global visitor counter Worker (Cloudflare + KV). Source + deploy steps in
// web/visitor-worker/. Update this if you deploy it under a different name/subdomain.
const VISITOR_COUNTER_WORKER = 'https://lashoedepeugh-visitor.lashoedepeugh.workers.dev';
const WEB3FORMS_ACCESS_KEY = '2aa7b618-3036-4ecc-8a7f-a68e50712d80';
const BOTTLE_PRICE = 14.99; // base / single-bottle price
const BULK_MIN_QTY = 12;
const MAX_RETAIL_QTY = 11;
// Volume discount — per-bottle price drops as the cart grows. MUST stay in sync
// with unitPriceCentsFor() in the Cloudflare Worker (the Worker is what actually
// charges the card). 1 → $14.99 · 2–4 → $12.99 ea · 5–8 → $12.99 ea (+free ship) · 9–11 → $11.59 ea
const unitPriceFor = (q) => (q >= 9 ? 11.59 : q >= 2 ? 12.99 : BOTTLE_PRICE);
// Flat shipping per order — mirrors the Cloudflare Worker (display only; the Worker
// is the source of truth for what's actually charged).
const shippingFor = (q) => (q >= 5 ? 0 : q >= 3 ? 1.95 : q === 2 ? 3.95 : 5.95);
const usd = (n) => `$${n.toFixed(2)}`;

// Price-banner bottle: hover or tap it and it "sprays" — a quick fan of mist
// droplets from the nozzle plus the same psst sound as the hero bottle.
// The nozzle sits at ~80.6% across / 3.6% down the bottle photo (same image as
// the hero), and the spray goes to the RIGHT, like the hero bottle.
const BANNER_DROPS = Array.from({ length: 26 }, (_, i) => {
    const angle = ((((i * 7) % 26) / 25) - 0.5) * 34 * (Math.PI / 180); // ±17° fan, like the hero
    const dist = 40 + ((i * 37) % 70);                                    // 40–110px
    return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        size: 3 + (i % 3),
        delay: (i % 5) * 0.025,
    };
});

// Any bottle photo that sprays on hover/tap. `nozzle` = [x, y] as fractions of
// the photo; `reach` scales how far the mist flies (bigger photo → longer spray).
// The mist is placed from the image's real drawn area, so it still lands on the
// nozzle when the photo is letterboxed by object-fit: contain.
function SprayBottle({ src, alt = '', imgStyle, wrapStyle, nozzle = [0.806, 0.036], reach = 1, label = 'Spray bottle — hover or tap to spray' }) {
    const [puff, setPuff] = useState(null);
    const last = useRef(0);
    const wrapRef = useRef(null);
    const imgRef = useRef(null);
    // Hover: 1.2s cooldown, same as the hero bottle. Click: a short gap only, so a
    // click right after a hover still sprays (with sound), but a phone tap — which
    // fires a hover and a click together — doesn't double up.
    const spray = (gap) => {
        const now = Date.now();
        if (now - last.current < gap) return;
        last.current = now;
        const img = imgRef.current, wrap = wrapRef.current;
        if (img && wrap && img.naturalWidth) {
            const r = img.getBoundingClientRect(), w = wrap.getBoundingClientRect();
            const s = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
            const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
            const x = r.left - w.left + (r.width - dw) / 2 + nozzle[0] * dw;
            const y = r.top - w.top + (r.height - dh) / 2 + nozzle[1] * dh;
            setPuff((p) => ({ n: (p ? p.n : 0) + 1, x, y }));
        }
        sprayPsst();
    };
    return (
        <span
            ref={wrapRef}
            className="banner-bottle"
            style={wrapStyle}
            onMouseEnter={() => spray(1200)}
            onClick={() => spray(350)}
            role="img"
            aria-label={label}
        >
            <img ref={imgRef} src={src} alt={alt} aria-hidden={alt ? undefined : 'true'} style={imgStyle} loading="lazy" />
            {puff && (
                <span className="banner-mist" key={puff.n} style={{ left: puff.x, top: puff.y }} aria-hidden="true">
                    {BANNER_DROPS.map((d, i) => (
                        <i
                            key={i}
                            style={{
                                '--dx': `${d.dx * reach}px`,
                                '--dy': `${d.dy * reach}px`,
                                width: d.size * Math.sqrt(reach),
                                height: d.size * Math.sqrt(reach),
                                animationDelay: `${d.delay}s`,
                            }}
                        />
                    ))}
                </span>
            )}
        </span>
    );
}

const BannerBottle = () => <SprayBottle src="/assets/bottle_thumb.webp" />;

const BOTTLE_OZ = 8; // bottle size, for the per-ounce price line
const perOz = (price) => usd(price / BOTTLE_OZ);

// ── Retail checkout: Clover Hosted Checkout via the Cloudflare Worker ──
const BuyWidget = ({ onBulk }) => {
    const [qty, setQty] = useState(1);
    const [status, setStatus] = useState('idle'); // idle | loading | error
    const [error, setError] = useState('');

    const unitPrice = unitPriceFor(qty);
    const shipping = shippingFor(qty);
    const subtotal = unitPrice * qty;
    const savings = (BOTTLE_PRICE - unitPrice) * qty;
    const total = subtotal + shipping;

    const checkout = async () => {
        setStatus('loading');
        setError('');
        try {
            const res = await fetch(CLOVER_CHECKOUT_WORKER, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: qty }),
            });
            const data = await res.json().catch(() => ({}));
            if (data.href) {
                window.location.href = data.href; // off to Clover's secure hosted page
            } else {
                setStatus('error');
                setError(data.error || 'Checkout is temporarily unavailable. Please try again.');
            }
        } catch {
            setStatus('error');
            setError('Network error. Please try again.');
        }
    };

    const stepBtn = { width: 44, height: 44, borderRadius: '0.6rem', border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '1.4rem', cursor: 'pointer', lineHeight: 1 };
    const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'rgba(255,255,255,0.85)', padding: '0.35rem 0' };

    return (
        <div style={{ maxWidth: 460, margin: '0 auto', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '1rem', padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.7)' }}>Quantity</span>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} style={stepBtn} aria-label="Decrease quantity">−</button>
                <span style={{ minWidth: 32, textAlign: 'center', color: '#fff', fontSize: '1.5rem', fontWeight: 700 }}>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(MAX_RETAIL_QTY, q + 1))} style={stepBtn} aria-label="Increase quantity">+</button>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '0.75rem 0', marginBottom: '1.5rem' }}>
                <div style={row}><span>{qty} × bottle</span><span>{usd(BOTTLE_PRICE * qty)}</span></div>
                {savings > 0 && (
                    <div style={{ ...row, color: '#86e3a3' }}>
                        <span>Volume discount ({usd(unitPrice)}/bottle)</span>
                        <span>−{usd(savings)}</span>
                    </div>
                )}
                <div style={row}><span>Shipping (USA)</span><span>{shipping === 0 ? 'FREE' : usd(shipping)}</span></div>
                <div style={{ ...row, color: '#fff', fontWeight: 700, fontSize: '1.25rem', paddingTop: '0.6rem' }}><span>Total</span><span>{usd(total)}</span></div>
            </div>

            <button type="button" onClick={checkout} disabled={status === 'loading'} className="btn btn-primary" style={{ width: '100%', background: '#fff', color: '#121f28', fontSize: '1.1rem', padding: '1rem' }}>
                {status === 'loading' ? 'Taking you to checkout…' : `Buy Now — ${usd(total)}`}
            </button>

            {/* Clover security Assurance Card (VikingCloud PCI badge) — opens the certificate in a small window */}
            <a
                href={ASSURANCE_CARD_URL}
                target="assurance_card"
                rel="noopener"
                onClick={(e) => {
                    e.preventDefault();
                    window.open(ASSURANCE_CARD_URL, 'assurance_card', 'width=500,height=535,menubar=no,resizable,scrollbars,location=no,top=100,left=100');
                }}
                style={{ display: 'block', width: 'fit-content', margin: '0.9rem auto 0' }}
            >
                <img src="https://produs-ccs-assurancecard-service.sgsonline.net/img/thumb.png" alt="VikingCloud Assurance Card — view our payment security certificate" style={{ display: 'block', width: 180, height: 'auto' }} />
            </a>

            {status === 'error' &&<p style={{ color: '#ffb4b4', fontSize: '0.9rem', marginTop: '0.75rem' }}>{error}</p>}

            <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.55)', marginTop: '1rem' }}>
                {qty < 2
                    ? `Add 1 more to save — 2+ bottles are just ${usd(unitPriceFor(2))} each. `
                    : qty < 5
                        ? `Add ${5 - qty} more for FREE shipping. `
                        : qty < 9
                            ? `Add ${9 - qty} more to drop to ${usd(unitPriceFor(9))}/bottle. `
                            : 'Best price unlocked — FREE shipping too! '}
                Secure checkout powered by Clover.
            </p>
            <button type="button" onClick={onBulk} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.75)', textDecoration: 'underline', cursor: 'pointer', marginTop: '0.75rem', fontSize: '0.9rem' }}>
                Ordering {BULK_MIN_QTY}+ bottles? Request bulk / wholesale pricing →
            </button>
        </div>
    );
};

// ── Bulk / wholesale request: emails the details via Web3Forms ──
const BulkRequestForm = ({ onBack }) => {
    const [form, setForm] = useState({ name: '', email: '', phone: '', quantity: '', message: '', botcheck: '' });
    const [status, setStatus] = useState('idle'); // idle | submitting | success | error
    const [error, setError] = useState('');
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const [captchaToken, setCaptchaToken] = useState('');
    const captchaRef = useRef(null);
    const HCAPTCHA_SITEKEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2'; // Web3Forms free-plan shared hCaptcha key

    const submit = async (e) => {
        e.preventDefault();
        // Honeypot: humans never see or fill this field. If it's set, it's a bot —
        // silently pretend success so it doesn't retry, and send nothing.
        if (form.botcheck) { setStatus('success'); return; }
        if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.quantity) {
            setStatus('error');
            setError('Please enter your name, a valid email, and the quantity you need.');
            return;
        }
        if (!captchaToken) {
            setStatus('error');
            setError('Please complete the “I am human” check below.');
            return;
        }
        setStatus('submitting');
        setError('');
        try {
            const res = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    access_key: WEB3FORMS_ACCESS_KEY,
                    subject: `Bulk Order Request — ${form.quantity} bottles`,
                    from_name: 'La Shoe de Peugh Website',
                    name: form.name,
                    email: form.email,
                    phone: form.phone,
                    quantity: form.quantity,
                    message: form.message,
                    botcheck: form.botcheck, // Web3Forms server-side honeypot
                    'h-captcha-response': captchaToken,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (data.success) {
                setStatus('success');
            } else {
                setStatus('error');
                setError(data.message || 'Something went wrong. Please try again.');
                captchaRef.current?.resetCaptcha();
                setCaptchaToken('');
            }
        } catch {
            setStatus('error');
            setError('Network error. Please try again.');
            captchaRef.current?.resetCaptcha();
            setCaptchaToken('');
        }
    };

    if (status === 'success') {
        return (
            <div style={{ maxWidth: 460, margin: '0 auto', padding: '2rem', background: 'rgba(46,139,87,0.18)', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.18)' }}>
                <p style={{ color: '#fff', fontSize: '1.1rem', margin: 0, lineHeight: 1.6 }}>Thanks! Your bulk request is in — we'll email you a custom quote shortly. 🌿</p>
                <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.8)', textDecoration: 'underline', cursor: 'pointer', marginTop: '1rem' }}>← Back to checkout</button>
            </div>
        );
    }

    return (
        <form onSubmit={submit} style={{ maxWidth: 460, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.9rem', textAlign: 'left' }}>
            {/* Honeypot — hidden from humans; bots that fill it are silently dropped */}
            <input type="text" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.botcheck} onChange={set('botcheck')} style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
            <input className="input-premium" placeholder="Your name" value={form.name} onChange={set('name')} required />
            <input className="input-premium" type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
            <input className="input-premium" placeholder="Phone (optional)" value={form.phone} onChange={set('phone')} />
            <input className="input-premium" type="number" min={BULK_MIN_QTY} placeholder={`Quantity needed (${BULK_MIN_QTY}+)`} value={form.quantity} onChange={set('quantity')} required />
            <textarea className="input-premium" rows={3} placeholder="Anything else? (optional)" value={form.message} onChange={set('message')} style={{ resize: 'vertical' }} />
            <HCaptcha
                ref={captchaRef}
                sitekey={HCAPTCHA_SITEKEY}
                reCaptchaCompat={false}
                theme="dark"
                onVerify={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken('')}
                onError={() => setCaptchaToken('')}
            />
            <button type="submit" className="btn btn-primary" disabled={status === 'submitting'} style={{ background: '#fff', color: '#121f28' }}>
                {status === 'submitting' ? 'Sending…' : 'Request Bulk Pricing'}
            </button>
            {status === 'error' && <p style={{ color: '#ffb4b4', fontSize: '0.9rem', margin: 0 }}>{error}</p>}
            <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.9rem' }}>← Back to standard checkout</button>
        </form>
    );
};

// Toggles between buying (1–11) and the bulk request form (12+).
const StoreWidget = () => {
    const [mode, setMode] = useState('buy');
    return mode === 'buy'
        ? <BuyWidget onBulk={() => setMode('bulk')} />
        : <BulkRequestForm onBack={() => setMode('buy')} />;
};

// ── Visitor counter ───────────────────────────────────────────────
// Real, shared global tally. The count lives in a Cloudflare Worker + KV store
// (see web/visitor-worker/); every visitor sees the same number. This browser is
// counted once (first visit), then just reads the live total on return visits.
// If the Worker is unreachable, we show the last number we saw — or nothing —
// but never a fabricated one.
const VisitorCounter = () => {
    const [count, setCount] = useState(null);

    useEffect(() => {
        // Local dev only: show a placeholder and NEVER call the real Worker
        // (that would add to the live count). Vite strips this from production builds.
        if (import.meta.env.DEV) {
            setCount(1216);
            return undefined;
        }

        const COUNTED = 'lsdp_counted';   // has this browser been counted?
        const CACHE = 'lsdp_count_cache'; // last real total we displayed
        let cancelled = false;

        // Show the last known real total immediately (avoids a blank flash).
        const cached = parseInt(localStorage.getItem(CACHE), 10);
        if (Number.isFinite(cached)) setCount(cached);

        // First visit from this browser increments the shared total; returning
        // visits just read it.
        const firstVisit = localStorage.getItem(COUNTED) !== '1';
        const url = `${VISITOR_COUNTER_WORKER}/${firstVisit ? 'hit' : 'count'}`;

        fetch(url, { method: firstVisit ? 'POST' : 'GET' })
            .then((r) => r.json())
            .then((d) => {
                if (cancelled || typeof d.count !== 'number') return;
                setCount(d.count);
                localStorage.setItem(CACHE, String(d.count));
                localStorage.setItem(COUNTED, '1');
            })
            .catch(() => { /* offline / worker down: keep cached value or stay hidden */ });

        return () => { cancelled = true; };
    }, []);

    if (count === null) return null;

    return (
        <p className="visitor-counter">
            <WalkingShoes />
            <ShoePrints />
            <span><strong>{count.toLocaleString()}</strong> have visited to save their soles</span>
            <ShoePrints />
        </p>
    );
};

// ── Shoe-sole prints ──────────────────────────────────────────────
// Unicode has no shoe-print character (👣 is BARE feet), so the mark is drawn:
// a forefoot and a separate heel, both cut by tread lines, which is what reads as
// a shoe sole at text size. Inherits colour via currentColor.
const ShoePrints = ({ style }) => (
    <svg viewBox="0 0 124 124" role="img" aria-label="shoe prints" style={{ height: '2.47em', width: 'auto', flexShrink: 0, ...style }}>
        <defs>
            <mask id="lsdp-tread" maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="110">
                <rect width="60" height="110" fill="#fff" />
                <path d="M0 14 30 8 60 14M0 25 30 19 60 25M0 36 30 30 60 36M0 47 30 41 60 47M0 79 30 73 60 79M0 90 30 84 60 90" fill="none" stroke="#000" strokeWidth="3.5" />
            </mask>
            <g id="lsdp-sole" mask="url(#lsdp-tread)">
                <path d="M30 2C44 2 52 14 52 30 52 42 47 50 44 59H16C13 50 8 42 8 30 8 14 16 2 30 2Z" />
                <path d="M17 67H43C44 76 44 83 42 91 40 101 35 107 30 107S20 101 18 91C16 83 16 76 17 67Z" />
            </g>
        </defs>
        <use href="#lsdp-sole" transform="translate(2 16) rotate(-10 30 55)" fill="currentColor" opacity="0.55" />
        <use href="#lsdp-sole" transform="translate(62 0) rotate(10 30 55)" fill="currentColor" opacity="0.9" />
    </svg>
);

// ── Walking shoes ("shoe parade") ─────────────────────────────────
// Little photo-real shoes that stroll left-to-right across the visitor-counter
// band, behind the text. Images are AI-generated side-view product shots, cut
// out to transparent WebP (public/assets/parade/, ~4–10 KB each, toes facing
// right). They all walk at the SAME pace and are spaced evenly (one slot each),
// so they never bunch up or overlap. `h` is each shoe's display height in px, set
// so they look true to scale next to each other (tall boots, flat flip-flop).
// Pure CSS animation — see `.walking-shoes` in index.css (hidden for
// reduced-motion users; `phone: true` marks the evenly spaced few shown on phones).
const WALKING_SHOES = [
    { kind: 'workboot', h: 27, stride: 0.8, phone: true },
    { kind: 'sneaker', h: 21, stride: 0.55 },
    { kind: 'heel', h: 24, stride: 0.42 },
    { kind: 'motoboot', h: 30, stride: 0.85, phone: true },
    { kind: 'flipflop', h: 12, stride: 0.38 },
    { kind: 'cowboy', h: 30, stride: 0.75 },
    { kind: 'workboot', h: 27, stride: 0.75, phone: true },
    { kind: 'loafer', h: 19, stride: 0.7 },
    { kind: 'motoboot', h: 30, stride: 0.8 },
];

const WalkingShoes = () => (
    <span className="walking-shoes" aria-hidden="true">
        {WALKING_SHOES.map(({ kind, h, phone, stride }, i) => (
            <span
                key={i}
                className={`walk-lane walk-${kind}${phone ? ' walk-phone' : ''}`}
                style={{ '--slot': i / WALKING_SHOES.length, '--stride': `${stride}s`, '--h': `${h}px` }}
            >
                <span className="walk-step">
                    <img src={`/assets/parade/${kind}.webp`} alt="" draggable="false" />
                </span>
            </span>
        ))}
    </span>
);

// ── Holiday backdrop (seasonal) ───────────────────────────────────
// A light touch of holiday: soft snow drifting down behind everything, plus a
// few peppermint candies (on-brand!) floating near the page edges. It sits in
// the page background (behind all content, never clickable) and switches itself
// OFF after HOLIDAY_UNTIL, so nothing needs deploying when the season ends.
// Still for reduced-motion visitors. Positions/sizes are fixed (not random) so
// the page looks the same on every load.
const HOLIDAY_UNTIL = new Date(2027, 0, 7); // shown through Jan 6, 2027

const SNOW = Array.from({ length: 28 }, (_, i) => ({
    left: (i * 37 + 11) % 100,             // spread across the width
    size: 3 + ((i * 7) % 5),               // 3–7px
    dur: 14 + ((i * 5) % 12),              // 14–25s to fall the full page
    delay: -((i * 3.7) % 25),              // already mid-fall on load
    sway: 10 + ((i * 13) % 30),            // sideways drift, px
}));

const CANDIES = [
    { left: '2.5%', top: '22%', size: 34, dur: 9 },
    { left: '94%', top: '38%', size: 28, dur: 11 },
    { left: '5%', top: '68%', size: 24, dur: 10 },
    { left: '91%', top: '80%', size: 36, dur: 12 },
    { left: '47%', top: '92%', size: 22, dur: 8 },
];

const HolidayBackdrop = () => {
    if (new Date() >= HOLIDAY_UNTIL) return null;
    return (
        <div className="holiday-bg" aria-hidden="true">
            {SNOW.map((f, i) => (
                <span
                    key={i}
                    className="snowflake"
                    style={{ left: `${f.left}%`, width: f.size, height: f.size, '--dur': `${f.dur}s`, '--delay': `${f.delay}s`, '--sway': `${f.sway}px` }}
                />
            ))}
            {CANDIES.map((c, i) => (
                <span
                    key={i}
                    className="peppermint"
                    style={{ left: c.left, top: c.top, width: c.size, height: c.size, '--dur': `${c.dur}s` }}
                />
            ))}
        </div>
    );
};

function App() {
    return (
        <div className="app">
            {/* <HolidayBackdrop /> — snow background turned off at Carol's request 2026-11-29 */}
            {/* Premium Navigation */}
            <nav className="navbar">
                <VisitorCounter />
                <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ fontSize: '1.2rem', margin: 0 }}>LA SHOE DE PEUGH</h2>
                    <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
                        {/* Text links hide on phones (index.css); Buy Now always stays. */}
                        <div className="nav-links-text">
                            <a href="#about" className="nav-link">Story</a>
                            <a href="#features" className="nav-link">Features</a>
                            <a href="#gallery" className="nav-link">Gallery</a>
                        </div>
                        <a href="#notify" className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem' }}>Buy Now</a>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="hero">
                <div className="container" style={{ display: 'flex', height: '100%' }}>
                    <div className="hero-content">
                        <motion.p
                            className="hero-eyebrow"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                        >
                            Peppermint Shoe &amp; Foot Spray
                        </motion.p>
                        <motion.h1
                            className="hero-title"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                        >
                            The Evolution of Freshness.
                        </motion.h1>
                        <motion.p
                            className="hero-tagline"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                            style={{ maxWidth: '600px', lineHeight: '1.5' }}
                        >
                            A crisp peppermint mist for shoes and feet. Natural deodorizers help keep away unwanted odors, leaving every step smelling clean and fresh.
                        </motion.p>
                        <motion.div
                            className="btn-group"
                            style={{ display: 'flex', gap: '1rem' }}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
                        >
                            <a href="#notify" className="btn btn-primary">Buy Now</a>
                            <a href="#about" className="btn btn-outline">How It Works</a>
                        </motion.div>
                        <motion.p
                            className="hero-trust"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.8, delay: 0.6 }}
                        >
                            <span className="stars" aria-hidden="true">★★★★★</span>
                            <span>From {usd(BOTTLE_PRICE)} · Free shipping on 5+ · Based in Owosso, MI</span>
                        </motion.p>
                    </div>
                </div>
                <div className="hero-3d">
                    <Scene />
                </div>
            </section>

            {/* Bold price band right under the hero — a stronger copy of the
                "A Closer Look" buy band. Same facts/prices, darker "we mean business" look. */}
            <section className="power-band-section">
                <div className="container">
                    <FadeIn>
                        <div className="cta-band power-band">
                            <BannerBottle />
                            <div className="cta-band-text">
                                <span className="power-band-kicker">Serious freshness. Honest price.</span>
                                <strong>Starting at <em>{usd(BOTTLE_PRICE)}</em></strong>
                                <span className="cta-band-size">Our 8 oz bottle is twice the size of 4 oz competitor sprays, at about the same price.</span>
                                <span>As low as {usd(unitPriceFor(9))} a bottle when you stock up · Free shipping on 5+</span>
                                {/* Per-ounce math: $14.99 / 8 oz and $11.59 / 8 oz. "About half" is vs
                                    4 oz natural mint sprays at ~$14-15 (~$3.50-3.75/oz), checked 2026-11-11. */}
                                <span className="power-band-peroz">
                                    Only <b>{perOz(BOTTLE_PRICE)}</b> per ounce — as low as <b>{perOz(unitPriceFor(9))}</b>/oz when you stock up.
                                    That's about half the per-ounce price of typical 4 oz sprays.
                                </span>
                            </div>
                            <a href="#notify" className="btn btn-primary">Buy Now</a>
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Value Proposition */}
            <section id="about" style={{ position: 'relative', zIndex: 10 }}>
                <div className="container">
                    <FadeIn>
                        <div className="glass-card" style={{ padding: '5rem 3rem', textAlign: 'center', background: 'var(--bg-gradient)' }}>
                            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: '1.5rem' }}>Step Out with Confidence</h2>
                            <p style={{ fontSize: '1.25rem', color: 'var(--text-light)', maxWidth: '800px', margin: '0 auto 2rem auto', lineHeight: '1.8' }}>
                                Peppermint oil tackles smelly feet and shoes with its crisp, natural power. It works to help keep stubborn odors away, while its strong, refreshing scent provides a long-lasting clean, cool feeling.
                            </p>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', textAlign: 'left', marginTop: '3rem' }}>
                                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '1rem' }}>
                                    <h4 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: 'var(--accent)' }}>How It Works on Feet</h4>
                                    <ul style={{ listStyleType: 'none', padding: 0 }}>
                                        <li style={{ marginBottom: '1rem' }}><strong>Fresher Feet:</strong> A crisp peppermint scent helps tired feet smell clean and fresh.</li>
                                        <li><strong>Cool & Refreshing:</strong> A revitalizing, cooling sensation on tired feet.</li>
                                    </ul>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '1rem' }}>
                                    <h4 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: '#4a90e2' }}>How It Works on Shoes</h4>
                                    <ul style={{ listStyleType: 'none', padding: 0 }}>
                                        <li style={{ marginBottom: '1rem' }}><strong>Stay Fresh & Confident:</strong> Natural deodorizers help to keep shoes fresh after a long day of active wear.</li>
                                        <li><strong>Keeps Them Fresh:</strong> Continued use brings effective results. It only takes a few seconds for a quick mist of freshness!</li>
                                    </ul>
                                </div>
                            </div>

                            {/* Cosmetic (non-drug) disclaimer. NOTE: a disclaimer does not
                                neutralise a non-compliant claim — FDA reads a product's overall
                                claims to decide whether it is being marketed as a drug. This
                                supports the claim cleanup, it does not substitute for it.
                                Deliberately NOT the "These statements have not been evaluated
                                by the FDA" line: that is the DSHEA dietary-supplement
                                disclaimer and does not apply to a cosmetic. */}
                            <p style={{ marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(18,31,40,0.12)', fontSize: '0.9rem', fontStyle: 'italic', color: 'var(--text-light)', maxWidth: '760px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.7 }}>
                                La Shoe de Peugh Shoe &amp; Foot Deodorizing Spray is a non-medicated foot and shoe deodorizer. This product contains a peppermint scent that does not mask odors. It is not a drug and is not intended to diagnose, treat, cure, or prevent any disease or condition. Individual results may vary.
                            </p>
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Features Section */}
            <section id="features">
                <div className="container">
                    <FadeIn>
                        <h2 className="section-title">What Makes It Different</h2>
                    </FadeIn>
                    {/* Columns live in .features-grid (index.css) so the 2x2 can collapse to
                        a single column on phones — an inline style can't carry a media query. */}
                    <div className="features-grid">
                        <FadeIn delay={0.1}>
                            <div className="glass-card" style={{ padding: '3rem 2rem', height: '100%' }}>
                                <div style={{ background: 'rgba(46, 139, 87, 0.12)', padding: '1rem', borderRadius: '1rem', display: 'inline-block', marginBottom: '1.5rem' }}>
                                    <ShieldCheck size={32} color="var(--accent)" />
                                </div>
                                <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Stay Fresh Longer</h3>
                                <p style={{ color: 'var(--text-light)' }}>Natural deodorizers help keep shoes and feet smelling fresh, wear after wear.</p>
                            </div>
                        </FadeIn>
                        <FadeIn delay={0.2}>
                            <div className="glass-card" style={{ padding: '3rem 2rem', height: '100%' }}>
                                <div style={{ background: 'rgba(74, 144, 226, 0.12)', padding: '1rem', borderRadius: '1rem', display: 'inline-block', marginBottom: '1.5rem' }}>
                                    <CheckCircle size={32} color="#4a90e2" />
                                </div>
                                <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Non-Medicated and Natural</h3>
                                <p style={{ color: 'var(--text-light)' }}>Our formula is completely non-medicated and made with natural ingredients — with no sticky residue on feet or footwear.</p>
                            </div>
                        </FadeIn>
                        <FadeIn delay={0.3}>
                            <div className="glass-card" style={{ padding: '3rem 2rem', height: '100%' }}>
                                <div style={{ background: 'rgba(255, 193, 7, 0.12)', padding: '1rem', borderRadius: '1rem', display: 'inline-block', marginBottom: '1.5rem' }}>
                                    <Lock size={32} color="#ffc107" />
                                </div>
                                <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Trigger-Lock Spray Nozzle</h3>
                                <p style={{ color: 'var(--text-light)' }}>Designed for athletes, professionals, and anyone on the go. The trigger locks so it won't spray by accident — just toss it in your gym bag, suitcase, or car and go. Unlock the trigger for a quick, fine mist whenever you need it.</p>
                            </div>
                        </FadeIn>
                        <FadeIn delay={0.4}>
                            <div className="glass-card" style={{ padding: '3rem 2rem', height: '100%' }}>
                                <div style={{ background: 'rgba(46, 139, 87, 0.12)', padding: '1rem', borderRadius: '1rem', display: 'inline-block', marginBottom: '1.5rem' }}>
                                    <Zap size={32} color="var(--accent)" />
                                </div>
                                <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>The Peppermint Difference</h3>
                                <p style={{ color: 'var(--text-light)' }}>Infused with crisp peppermint oil to provide a revitalizing, cooling sensation while naturally enhancing freshness.</p>
                            </div>
                        </FadeIn>
                    </div>

                    {/* Ingredients Section */}
                    <FadeIn delay={0.5}>
                        <div className="ingredients-box" style={{ marginTop: '4rem', padding: '3rem', background: 'rgba(255, 255, 255, 0.4)', borderRadius: '1rem', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.5)', textAlign: 'center' }}>
                            <h3 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>Pure Ingredients</h3>
                            <p style={{ fontSize: '1.1rem', color: 'var(--text-dark)', lineHeight: '1.8', maxWidth: '800px', margin: '0 auto' }}>
                                <strong>Ingredients:</strong> Distilled Water, Alcohol-Free Steam Distilled Witch Hazel, 100% Pure and Natural Peppermint Essential Oil Steam Distilled from the Leaf, Calcium Bentonite.
                            </p>
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Product Showcase */}
            <section id="product-showcase" style={{ padding: '4rem 0', position: 'relative', zIndex: 10 }}>
                <div className="container">
                    <FadeIn>
                        <h2 className="section-title">A Closer Look</h2>
                    </FadeIn>
                    {/* Was three bottle photos. The two back/side shots showed the OLD label,
                        whose "antimicrobial properties" / "Antimicrobial Formula" wording is an
                        FDA drug claim (and contradicted "non-medicated" on the same label), so
                        they were replaced by the corrected flat label artwork. The flat artwork
                        also reads far better than a curved label wrapped around a bottle:
                        1545px of source across ~830px on screen is a ~1.9x downscale, versus
                        the ~9x that made the photographed labels unreadable. */}
                    <div className="showcase-grid">
                        <FadeIn>
                            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                                {/* Nozzle = right face of the square cap, ~81% across / 3.1% down this photo. */}
                                <SprayBottle
                                    src="/assets/bottle_front.webp"
                                    alt="La Shoe de Peugh Shoe &amp; Foot Deodorizing Spray bottle, front label"
                                    label="La Shoe de Peugh Shoe & Foot Deodorizing Spray bottle — hover or tap to spray"
                                    nozzle={[0.81, 0.031]}
                                    reach={2}
                                    wrapStyle={{ display: 'block', width: '100%' }}
                                    imgStyle={{ width: '100%', height: 'clamp(400px, 46vw, 620px)', objectFit: 'contain', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.15))' }}
                                />
                            </div>
                        </FadeIn>
                        <FadeIn delay={0.1}>
                            <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                                {/* The artwork carries its own white ground, so rounding it and
                                    floating it on a shadow makes that read as the printed label
                                    itself rather than a white rectangle pasted on the glass. */}
                                <img src="/assets/label_full.png" alt="The full product label: a non-medicated deodorizing mist spray. Contains natural ingredients, no residue build-up, natural fragrance, safe for fabrics, natural deodorizer, trigger-lock spray nozzle. Directions: spray 2-3 mists inside each shoe after wear; mist feet before socks and shoes. Ingredients: distilled water, alcohol-free steam-distilled witch hazel, 100% pure and natural peppermint essential oil steam-distilled from the leaf, calcium bentonite. Net weight 8 oz. Made in the USA." style={{ width: '100%', height: 'auto', objectFit: 'contain', borderRadius: '0.75rem', boxShadow: '0 12px 32px rgba(18, 31, 40, 0.16)' }} loading="lazy" />
                            </div>
                        </FadeIn>
                    </div>

                    {/* Mid-page buy moment, so the price isn't only at the very bottom */}
                    <FadeIn>
                        <div className="glass-card cta-band">
                            <BannerBottle />
                            <div className="cta-band-text">
                                <strong>Starting at {usd(BOTTLE_PRICE)}</strong>
                                {/* Comparison is to 4 oz natural mint sprays (~$14-15: Rocket Pure, GIDDY,
                                    Elite Sportz, Lumi), checked 2026-11-11. Not every brand is 4 oz
                                    (Gold Standard 6 oz, Pura D'Or 8 oz), so keep the "4 oz" qualifier. */}
                                <span className="cta-band-size">Our 8 oz bottle is twice the size of 4 oz competitor sprays, at about the same price.</span>
                                <span>As low as {usd(unitPriceFor(9))} a bottle when you stock up · Free shipping on 5+</span>
                                <span className="cta-band-peroz">
                                    Only <b>{perOz(BOTTLE_PRICE)}</b> per ounce — as low as <b>{perOz(unitPriceFor(9))}</b>/oz when you stock up.
                                    That's about half the per-ounce price of typical 4 oz sprays.
                                </span>
                            </div>
                            <a href="#notify" className="btn btn-primary">Buy Now</a>
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Image Gallery */}
            <section id="gallery">
                <div className="container">
                    <FadeIn>
                        <h2 className="section-title">Fresh Fits for Every Footwear</h2>
                    </FadeIn>
                    <GalleryGrid />
                    <FadeIn>
                        <p style={{ textAlign: 'center', marginTop: '4rem', fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', fontWeight: 700, fontStyle: 'italic', lineHeight: 1.3, color: 'var(--text-light)' }}>
                            Perfect for <strong>sneakers, boots, heels, work shoes & more.</strong>
                        </p>
                    </FadeIn>
                </div>
            </section>

            {/* Testimonials */}
            <section id="testimonials" style={{ padding: '6rem 0' }}>
                <div className="container">
                    <FadeIn>
                        <h2 className="section-title">What People Are Saying</h2>
                        {/* "guaranteed freshness" claimed a guarantee that exists nowhere on the
                            site or in the refund policy. "Saving their soles" also echoes the
                            footer visitor counter, so the two now share a voice. */}
                        <p className="testimonials-intro">
                            <span className="testimonials-tagline">
                                <ShoePrints />
                                <span className="tagline-words">
                                    <span className="tagline-lead">Discover why athletes, professionals, and everyday people trust</span>
                                    <span className="tagline-brand"><strong>La Shoe de Peugh</strong> <em>To Save Their Soles</em></span>
                                </span>
                                <ShoePrints />
                            </span>
                        </p>
                    </FadeIn>
                    <div className="testimonials-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                        <FadeIn delay={0.1}>
                            <div className="testimonial-card glass-card" style={{ padding: '2.5rem 2rem', borderTop: '4px solid var(--accent)' }}>
                                <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#f0a500' }}>
                                    ★★★★★
                                </div>
                                <p style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '2rem', lineHeight: '1.6' }}>
                                    "I work 12-hour shifts constantly on my feet. This spray is a lifesaver. The peppermint smells amazing and it handles my odor problems. Highly recommend."
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '40px', height: '40px', background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold' }}>JS</div>
                                    <div>
                                        <h4 style={{ margin: 0, fontSize: '1rem' }}>James S.</h4>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Factory Maintenance · Tennessee</span>
                                    </div>
                                </div>
                            </div>
                        </FadeIn>

                        <FadeIn delay={0.2}>
                            <div className="testimonial-card glass-card" style={{ padding: '2.5rem 2rem', borderTop: '4px solid #4a90e2' }}>
                                <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#f0a500' }}>
                                    ★★★★★
                                </div>
                                <p style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '2rem', lineHeight: '1.6' }}>
                                    "I bought this for my gym bag and my life will never be the same. My gym shoes are usually horrid, but 2 mists of this after my workout and they smell minty fresh the next day."
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '40px', height: '40px', background: '#4a90e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold' }}>SK</div>
                                    <div>
                                        <h4 style={{ margin: 0, fontSize: '1rem' }}>Sarah K.</h4>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Fitness Enthusiast · Michigan</span>
                                    </div>
                                </div>
                            </div>
                        </FadeIn>

                        <FadeIn delay={0.3}>
                            <div className="testimonial-card glass-card" style={{ padding: '2.5rem 2rem', borderTop: '4px solid var(--accent)' }}>
                                <div style={{ display: 'flex', gap: '0.2rem', marginBottom: '1rem', color: '#f0a500' }}>
                                    ★★★★★
                                </div>
                                <p style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '2rem', lineHeight: '1.6' }}>
                                    "Finally, a deodorizer that doesn't just smell like chemicals. The cooling sensation on my feet is a great bonus. Perfect for my kids' sports cleats too!"
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '40px', height: '40px', background: 'var(--text-dark)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 'bold' }}>MT</div>
                                    <div>
                                        <h4 style={{ margin: 0, fontSize: '1rem' }}>Marcus T.</h4>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Parent & Coach · Michigan</span>
                                    </div>
                                </div>
                            </div>
                        </FadeIn>
                    </div>
                </div>
            </section>

            {/* Contact / Notify / Pre-order Section */}
            <section id="notify" style={{ position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#121f28', zIndex: 0 }}></div>
                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <FadeIn>
                        <div className="glass-card" style={{ padding: '5rem 3rem', textAlign: 'center', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <h2 style={{ fontSize: '3rem', marginBottom: '1rem', color: '#fff' }}>Order Yours Today</h2>
                            <p style={{ marginBottom: '3rem', fontSize: '1.2rem', color: 'rgba(255,255,255,0.7)', maxWidth: '600px', margin: '0 auto 3rem auto' }}>
                                <strong style={{ color: '#fff' }}>Starting at {usd(BOTTLE_PRICE)} — as low as {usd(unitPriceFor(9))} a bottle when you stock up.</strong><br />
                                <span style={{ color: '#86e3a3', fontWeight: 600 }}>Our 8 oz bottle is twice the size of 4 oz competitor sprays, at about the same price.</span><br />
                                Confidence &amp; Freshness shipped to your door. Buy a single bottle or stock up — shipping drops as you add more, and orders of 5+ ship FREE.
                            </p>
                            <StoreWidget />
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Footer */}
            <footer style={{ padding: '4rem 0', background: '#0a1117', color: '#fff', textAlign: 'center' }}>
                <div className="container">
                    <h2 style={{ color: '#fff', marginBottom: '2rem', fontSize: '1.5rem', letterSpacing: '0.1em' }}>LA SHOE DE PEUGH</h2>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '3rem' }}>
                        <a href="mailto:lashoedepeugh@aol.com" aria-label="Email La Shoe de Peugh" style={{ color: 'rgba(255,255,255,0.6)', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}><Mail size={24} /></a>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem 2rem', fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', marginBottom: '2rem' }}>
                        <a href="/privacy.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Privacy Policy</a>
                        <a href="/terms.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Terms of Use</a>
                        <a href="/shipping.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Shipping</a>
                        <a href="/refund.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Refunds &amp; Returns</a>
                        <a href="/smelly-feet.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Smelly Feet?</a>
                        <a href="/contact.html" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.3s' }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'inherit'}>Contact</a>
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>&copy; 2026 La Shoe de Peugh, Owosso, MI 48867. All rights reserved.</p>
                </div>
            </footer>
        </div>
    )
}

export default App
