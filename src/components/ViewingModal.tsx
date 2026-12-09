import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, MessageCircle } from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { getCapturedUtm } from '../lib/analytics.ts';

export const ViewingModal: React.FC = () => {
  const {
    settings,
    viewingModalOpen,
    viewingModalRefCode,
    closeViewingModal,
    triggerWhatsApp,
  } = useSite();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [propertyRef, setPropertyRef] = useState(viewingModalRefCode);
  const [budgetRange, setBudgetRange] = useState('');
  const [preferredViewingDate, setPreferredViewingDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setPropertyRef(viewingModalRefCode);
    setSubmitted(false);
    setError('');
  }, [viewingModalRefCode, viewingModalOpen]);

  if (!viewingModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const utm = getCapturedUtm();
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          email,
          propertyRef,
          budgetRange,
          preferredViewingDate,
          message,
          leadSource: preferredViewingDate ? 'Viewing Request' : 'Advisory Consultation',
          ...utm,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit request.');
      }

      setSubmitted(true);
      setCustomerName('');
      setPhone('');
      setEmail('');
      setBudgetRange('');
      setPreferredViewingDate('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewing-modal-title"
      onClick={closeViewingModal}
    >
      <div
        className="relative w-full max-w-xl bg-white rounded-t-[24px] sm:rounded-[22px] p-5 sm:p-8 md:p-10 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-black/15 mx-auto mb-4" />
        <button
          type="button"
          onClick={closeViewingModal}
          aria-label="Close booking dialog"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-11 h-11 rounded-xl bg-[#f7f5f1] hover:bg-[#ebe5da] flex items-center justify-center text-[#161616] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="py-8 text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#f1e8da] flex items-center justify-center text-[#8f6a43]">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3
              id="viewing-modal-title"
              className="font-display text-2xl font-normal text-[#161616]"
            >
              Consultation Confirmed
            </h3>
            <p className="text-sm text-[#5f5a52] max-w-md mx-auto">
              Our advisory desk at {settings.businessName} has received your request
              {propertyRef ? ` regarding ${propertyRef}` : ''}. A dedicated property
              advisor will contact you shortly.
            </p>
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => triggerWhatsApp(propertyRef || undefined)}
                className="btn-s"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </button>
              <button type="button" onClick={closeViewingModal} className="btn-p">
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2 pr-10 mb-6">
              <p className="eyebrow-label">{settings.businessName} · Advisory</p>
              <h3
                id="viewing-modal-title"
                className="font-display text-2xl md:text-3xl font-light text-[#161616]"
              >
                Schedule a <strong className="font-medium">Viewing or Consultation</strong>
              </h3>
              <p className="text-sm text-[#5f5a52]">
                Arrange a private property tour, leasing briefing, or investment
                consultation with our advisors.
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+254 7XX XXX XXX"
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Property Reference
                  </label>
                  <input
                    type="text"
                    value={propertyRef}
                    onChange={(e) => setPropertyRef(e.target.value)}
                    placeholder="e.g. ARE-101"
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    value={preferredViewingDate}
                    onChange={(e) => setPreferredViewingDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                    Budget / Lease Bracket
                  </label>
                  <select
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                  >
                    <option value="">Select guide bracket</option>
                    <option value="Rental / Lease (Under KES 500k/mo)">Rental / Lease (Under KES 500k/mo)</option>
                    <option value="Commercial Lease (KES 500k+/mo)">Commercial Lease (KES 500k+/mo)</option>
                    <option value="Purchase (KES 10M – 35M)">Purchase (KES 10M – 35M)</option>
                    <option value="Purchase (KES 35M – 80M)">Purchase (KES 35M – 80M)</option>
                    <option value="Purchase / Investment (KES 80M+)">Purchase / Investment (KES 80M+)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                  Notes or Requirements
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share preferred locations, category, sale or lease intent, or viewing availability..."
                  className="w-full px-4 py-3 rounded-xl border border-black/15 bg-[#f7f5f1]/60 text-sm focus:outline-none focus:border-[#b8936a]"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => triggerWhatsApp(propertyRef || undefined)}
                  className="btn-t sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Instead
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-p"
                >
                  {submitting ? 'Submitting...' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
