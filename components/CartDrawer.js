'use client';

import { useRef, useState } from 'react';
import { useCartStore } from '@/store/useCartStore';
import { useApp } from '@/context/AppContext';
import { 
  X, 
  Trash2, 
  Train, 
  Tag, 
  ArrowRight, 
  ShoppingBag, 
  CheckCircle2, 
  Calendar, 
  Users, 
  Ticket
} from 'lucide-react';
import DigitalTicketModal from './DigitalTicketModal';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useDialogLayer } from '@/hooks/useDialogLayer';

export default function CartDrawer() {
  const { 
    items, 
    isCartOpen, 
    setCartOpen, 
    removeItem, 
    clearCart, 
    activeCoupon, 
    couponDiscountPercent, 
    applyCoupon, 
    removeCoupon, 
    getCartTotals 
  } = useCartStore();

  const { addToast } = useApp();
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const [selectedTicketForPass, setSelectedTicketForPass] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const dialogRef = useRef(null);

  const dialogLayer = useDialogLayer(isCartOpen);
  useEscapeKey(isCartOpen, () => setCartOpen(false), dialogLayer);
  useDialogFocus(isCartOpen, dialogRef, dialogLayer);

  if (!isCartOpen) return null;

  const totals = getCartTotals();

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponMsg(res);
    if (res.success) {
      addToast(res.message, 'success');
      setCouponInput('');
    } else {
      addToast(res.message, 'error');
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setIsCheckingOut(true);
    addToast('Completing the sample checkout. No real ticket will be reserved.', 'info');

    setTimeout(() => {
      setIsCheckingOut(false);
      const bookedTicket = items[0];
      const pnrGenerated = '2' + Math.floor(100000000 + Math.random() * 900000000);
      setSelectedTicketForPass({ ...bookedTicket, pnr: pnrGenerated, demo: true });
      addToast(`Sample checkout complete. Demo reference: ${pnrGenerated}`, 'success');
      // Only the checked-out journey leaves the cart; other planned journeys stay.
      removeItem(bookedTicket.id);
    }, 1200);
  };

  return (
    <>
      {/* Slide-over Backdrop */}
      <div 
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm transition-opacity animate-fadeIn"
      />

      {/* Slide-over Drawer Panel */}
      <aside ref={dialogRef} role="dialog" aria-modal="true" aria-label="Demo journey cart" className="fixed inset-y-0 right-0 z-[111] w-full max-w-md bg-[var(--bg-surface)] border-l border-[var(--border-main)] shadow-2xl flex flex-col justify-between font-mono animate-slideInRight">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-main)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} className="text-amber-500 dark:text-station-yellow" />
            <span className="text-sm font-bold text-[var(--text-main)] tracking-wide">
              DEMO JOURNEY CART ({items.length})
            </span>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 p-1"
                title="Clear all tickets"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => setCartOpen(false)}
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <p className="px-5 py-2 border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 font-sans">
          Demonstration only. No real fare is charged and no railway reservation is made.
        </p>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-16">
              <div className="w-14 h-14 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-dim)]">
                <Ticket size={28} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">Your Journey Cart is Empty</p>
              <p className="text-xs text-[var(--text-muted)] max-w-xs">
                Explore sample fares and booking steps. This demo does not reserve berths.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)]/80 shadow-sm space-y-3 transition-all hover:border-amber-400 dark:hover:border-station-yellow/50"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-[var(--text-main)]">
                      <Train size={15} className="text-amber-500 dark:text-station-yellow" />
                      <span>{item.trainNumber}</span>
                      <span className="text-xs text-[var(--text-muted)] font-normal truncate max-w-[170px]">
                        {item.trainName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-[var(--text-muted)] font-semibold">
                      <span>{item.fromStation}</span>
                      <ArrowRight size={12} className="text-amber-500" />
                      <span>{item.toStation}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                    title="Remove ticket"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-station-yellow font-bold">
                    CLASS {item.travelClass || '3A'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                    QUOTA {item.quota || 'GN'}
                  </span>
                  <span className="flex items-center gap-1 text-[var(--text-muted)]">
                    <Calendar size={11} /> {item.travelDate || 'Selected Run'}
                  </span>
                  <span className="flex items-center gap-1 text-[var(--text-muted)] ml-auto">
                    <Users size={11} /> {(item.passengers?.length || 1)} Pax
                  </span>
                </div>

                <div className="pt-2 border-t border-[var(--border-main)]/80 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Sample base fare:</span>
                  <span className="text-sm font-black text-[var(--text-main)]">
                    ₹{item.baseFare * (item.passengers?.length || 1)}
                  </span>
                </div>
              </div>
            ))
          )}

          {/* Coupon Code Section */}
          {items.length > 0 && (
            <div className="pt-2">
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Tag size={13} className="absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon (e.g. RAIL10)"
                      className="w-full pl-8 pr-3 py-2 text-xs uppercase bg-[var(--bg-elevated)] border border-[var(--border-main)] rounded-lg outline-none focus:border-station-yellow"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-2 text-xs font-bold rounded-lg bg-[var(--bg-elevated)] hover:bg-station-yellow hover:text-black transition-colors"
                  >
                    Apply
                  </button>
                </div>

                {activeCoupon && (
                  <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800">
                    <span className="flex items-center gap-1">
                      <Tag size={12} /> {activeCoupon} ({couponDiscountPercent}% sample discount)
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-slate-400 hover:text-rose-500 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Order Summary & Checkout Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[var(--border-main)] bg-[var(--bg-elevated)] space-y-3">
            <div className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <div className="flex justify-between">
                <span>Sample fares ({totals.totalPassengers} Pax):</span>
                <span>₹{totals.totalBase}</span>
              </div>
              <div className="flex justify-between">
                <span>Sample superfast surcharge:</span>
                <span>₹{totals.superfastCharge}</span>
              </div>
              <div className="flex justify-between">
                <span>Sample reservation fee:</span>
                <span>₹{totals.reservationFee}</span>
              </div>
              {totals.quotaCharge !== 0 && (
                <div className="flex justify-between">
                  <span>Sample quota surcharge:</span>
                  <span>₹{totals.quotaCharge}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Sample GST:</span>
                <span>₹{totals.gst}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Discount Applied:</span>
                  <span>-₹{totals.discount}</span>
                </div>
              )}
              <div className="pt-2 border-t border-[var(--border-main)] flex justify-between text-sm font-black text-[var(--text-main)]">
                <span>Estimated demo total:</span>
                <span className="text-amber-600 dark:text-station-yellow text-base">₹{totals.grandTotal}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isCheckingOut}
              className="w-full py-3 rounded-xl bg-amber-500 dark:bg-station-yellow text-black font-black text-xs tracking-wider uppercase hover:opacity-95 active:scale-[0.99] transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isCheckingOut ? (
                <>
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full"></span>
                  <span>COMPLETING SAMPLE CHECKOUT...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>COMPLETE DEMO CHECKOUT</span>
                </>
              )}
            </button>
          </div>
        )}
      </aside>

      {/* Digital Boarding Pass Modal */}
      {selectedTicketForPass && (
        <DigitalTicketModal
          ticket={selectedTicketForPass}
          isOpen={Boolean(selectedTicketForPass)}
          onClose={() => setSelectedTicketForPass(null)}
        />
      )}
    </>
  );
}
