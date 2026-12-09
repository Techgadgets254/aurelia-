import React from 'react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext.tsx';
import { BrandLogo } from './BrandLogo.tsx';

export const Footer: React.FC = () => {
  const { settings, currency, setCurrency, triggerWhatsApp } = useSite();

  return (
    <footer className="bg-white border-t border-black/10 pt-14 md:pt-20 lg:pt-24 pb-24 md:pb-14 text-[#1f1e1c]">
      <div className="wrap-editorial">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-12 lg:pb-14 border-b border-black/10">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-5">
            <Link
              to="/"
              aria-label={settings.businessName}
              className="inline-block hover:opacity-80 transition-opacity"
            >
              <BrandLogo variant="footer" />
            </Link>

            <p className="font-display font-light text-xl sm:text-2xl text-[#161616] max-w-sm leading-snug">
              Curated residential, commercial, and{' '}
              <strong className="font-medium">investment real estate.</strong>
            </p>

            <p className="text-sm text-[#5f5a52] max-w-md leading-relaxed">
              {settings.companyDescription}
            </p>

            <div className="pt-2 flex items-center gap-3">
              <span className="text-xs font-display font-semibold tracking-[0.14em] uppercase text-[#5f5a52]">
                Display Currency
              </span>
              <div className="inline-flex rounded-lg border border-black/15 p-0.5 bg-[#f7f5f1]">
                {(['KES', 'USD'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={`min-h-[34px] px-3 py-1 text-xs font-display font-semibold rounded-md transition-colors cursor-pointer ${
                      currency === code
                        ? 'bg-[#161616] text-white'
                        : 'text-[#5f5a52] hover:text-[#161616]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Categories Column */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="eyebrow-label text-[#8f6a43]">Properties</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/properties" className="hv-l text-[#1f1e1c]">
                  All Properties
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?listingType=For+Sale"
                  className="hv-l text-[#1f1e1c]"
                >
                  Properties For Sale
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?listingType=For+Rent"
                  className="hv-l text-[#1f1e1c]"
                >
                  Rentals &amp; Leasing
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?propertyCategory=Luxury+Homes"
                  className="hv-l text-[#1f1e1c]"
                >
                  Luxury Homes &amp; Villas
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?propertyCategory=Commercial"
                  className="hv-l text-[#1f1e1c]"
                >
                  Commercial &amp; Offices
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?newDevelopment=true"
                  className="hv-l text-[#1f1e1c]"
                >
                  New Developments
                </Link>
              </li>
              <li>
                <Link
                  to="/properties?propertyCategory=Land+%26+Plots"
                  className="hv-l text-[#1f1e1c]"
                >
                  Land &amp; Plots
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="eyebrow-label text-[#8f6a43]">Company</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services" className="hv-l text-[#1f1e1c]">
                  Our Services
                </Link>
              </li>
              <li>
                <Link to="/about" className="hv-l text-[#1f1e1c]">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/location" className="hv-l text-[#1f1e1c]">
                  Locations &amp; Markets
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hv-l text-[#1f1e1c]">
                  Book a Consultation
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hv-l text-[#1f1e1c]">
                  Portfolio Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-4">
            <h4 className="eyebrow-label text-[#8f6a43]">Advisory Office</h4>
            <ul className="space-y-3 text-sm text-[#1f1e1c]">
              <li className="text-[#5f5a52] leading-relaxed">
                {settings.officeAddress}
              </li>
              <li>
                <a href={`tel:${settings.telephone}`} className="hv-l">
                  {settings.telephone}
                </a>
              </li>
              <li className="break-words">
                <a href={`mailto:${settings.email}`} className="hv-l break-words">
                  {settings.email}
                </a>
              </li>
              <li className="pt-1">
                <button
                  type="button"
                  onClick={() => triggerWhatsApp()}
                  className="btn-s sm"
                >
                  WhatsApp Advisory Desk
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5f5a52]">
          <p>
            © {new Date().getFullYear()} {settings.businessName}. Sales, Leasing &amp; Real
            Estate Advisory.
          </p>
          <p className="max-w-md sm:text-right">
            Business details, prices, and sample listings are editable company
            placeholders managed from the admin portal.
          </p>
        </div>
      </div>
    </footer>
  );
};
