import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { usePageTitle } from '../lib/animations.ts';
import { useSite } from '../context/SiteContext.tsx';
import { getCapturedUtm } from '../lib/analytics.ts';

export const ContactPage: React.FC = () => {
  const { settings, triggerWhatsApp } = useSite();

  usePageTitle(
    `Contact & Consultations — ${settings.businessName}`,
    'Speak with our real estate advisors regarding property sales, rentals and leasing, property management, or investment mandates.'
  );

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [propertyRef, setPropertyRef] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [preferredViewingDate, setPreferredViewingDate] = useState('');
  const [leadSource, setLeadSource] = useState('Viewing Request');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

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
          leadSource,
          ...utm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-[60px] md:pt-[68px] lg:pt-[72px] bg-white">
      <section className="py-12 sm:py-16 md:py-20 bg-[#f7f5f1] border-b border-black/10">
        <div className="wrap-editorial max-w-4xl space-y-3.5 md:space-y-4">
          <p className="eyebrow-label">{settings.businessName} · Advisory Desk</p>
          <h1 className="heading-editorial text-[#161616]">
            Speak with our <strong className="font-medium">property advisors.</strong>
          </h1>
          <p className="text-sm sm:text-base text-[#5f5a52] max-w-2xl">
            Arrange a viewing, enquire about buying, renting, or listing a property, or
            request a confidential advisory consultation across our real estate services.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 md:py-20">
        <div className="wrap-editorial grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 lg:gap-14">
          {/* Direct Channels */}
          <div className="md:col-span-5 space-y-8">
            <div className="space-y-6">
              <h2 className="font-display font-medium text-2xl text-[#161616]">
                Direct Advisory Channels
              </h2>
              <div className="space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-5 h-5 text-[#8f6a43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-medium text-[#161616]">
                      Office Address
                    </p>
                    <p className="text-[#5f5a52] mt-0.5">{settings.officeAddress}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Phone className="w-5 h-5 text-[#8f6a43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-medium text-[#161616]">Telephone</p>
                    <a href={`tel:${settings.telephone}`} className="hv-l text-[#5f5a52]">
                      {settings.telephone}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Mail className="w-5 h-5 text-[#8f6a43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-medium text-[#161616]">Email</p>
                    <a href={`mailto:${settings.email}`} className="hv-l text-[#5f5a52]">
                      {settings.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[20px] bg-[#161616] text-white p-7 space-y-4">
              <p className="eyebrow-label !text-[#e6cfb4]">Instant Messaging</p>
              <h3 className="font-display font-medium text-xl">
                Connect via WhatsApp
              </h3>
              <p className="text-sm text-white/75 leading-relaxed">
                Receive floor plans, rental terms, title briefs, and immediate viewing
                appointments directly from our advisory desk.
              </p>
              <button
                type="button"
                onClick={() => triggerWhatsApp(propertyRef || undefined)}
                className="btn-p w-full"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp Chat
              </button>
            </div>
          </div>

          {/* Enquiry & Consultation Form */}
          <div className="md:col-span-7">
            <div className="rounded-[20px] md:rounded-[22px] bg-[#f7f5f1] border border-black/10 p-5 sm:p-7 md:p-10">
              {submitted ? (
                <div className="py-12 text-center space-y-5">
                  <div className="w-14 h-14 mx-auto rounded-full bg-white flex items-center justify-center text-[#8f6a43] shadow-sm">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h2 className="font-display text-2xl font-medium text-[#161616]">
                    Enquiry Received
                  </h2>
                  <p className="text-sm text-[#5f5a52] max-w-md mx-auto">
                    Thank you, {customerName}. Your request has been logged with our
                    advisory team and a specialist will contact you promptly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setCustomerName('');
                      setPhone('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="btn-t sm"
                  >
                    Send Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-1">
                    <h2 className="font-display font-medium text-xl sm:text-2xl text-[#161616]">
                      Book a Viewing or Advisory Consultation
                    </h2>
                    <p className="text-sm text-[#5f5a52]">
                      Submit your requirements and our team will follow up directly.
                    </p>
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                      {error}
                    </div>
                  )}

                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {[
                      'Viewing Request',
                      'Sales / Acquisition',
                      'Rentals / Leasing',
                      'List a Property / Management',
                    ].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setLeadSource(mode)}
                        className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-display font-semibold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          leadSource === mode
                            ? 'bg-[#161616] text-white'
                            : 'bg-white text-[#5f5a52] border border-black/10 hover:text-[#161616]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>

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
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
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
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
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
                        placeholder="you@example.com"
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                        Property Reference (Optional)
                      </label>
                      <input
                        type="text"
                        value={propertyRef}
                        onChange={(e) => setPropertyRef(e.target.value)}
                        placeholder="e.g. ARE-101"
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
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
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-display font-semibold uppercase tracking-[0.1em] text-[#5f5a52] mb-1.5">
                        Budget / Lease Bracket
                      </label>
                      <select
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
                      >
                        <option value="">Select bracket</option>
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
                      Message
                    </label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share preferred property categories, locations, service enquiries, or appointment timings..."
                      className="w-full px-4 py-3 rounded-xl border border-black/15 bg-white text-sm focus:outline-none focus:border-[#b8936a]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-p lg w-full sm:w-auto"
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
