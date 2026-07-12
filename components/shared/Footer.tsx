"use client";

import Image from "next/image";
import Link from "next/link";
import { Phone, Mail, Clock } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-kinzo-navy text-white">
      <div className="container-kinzo section-padding !py-14 lg:!py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">

          {/* Brand column */}
          <div className="lg:col-span-2">
            <Link href="/" aria-label="KinZo Care Home">
              <Image
                src="/kinzo_logo.png"
                alt="KinZo Care"
                width={160}
                height={60}
                className="h-[52px] w-auto object-contain mb-6 brightness-0 invert"
              />
            </Link>
            <p className="text-white/60 text-sm leading-relaxed max-w-sm mb-2">
              {t("footer.tagline")}
            </p>
            <p className="text-white/60 text-sm leading-relaxed max-w-sm mb-6">
              {t("footer.desc")}
            </p>
            <p className="font-serif italic text-kinzo-teal text-sm">
              &ldquo;Medicine treats the body. Presence heals the person.&rdquo;
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-semibold text-white mb-5 text-xs uppercase tracking-[0.18em]">
              Navigate
            </h4>
            <ul className="space-y-3 text-sm text-white/55">
              {[
                ["How It Works",   "/#how-it-works"],
                ["Services",       "/#services"    ],
                ["For Families",   "/#families"    ],
                ["Our Connectors", "/#connectors"  ],
                ["About Us",       "/#about"       ],
                ["Contact",        "/#contact"     ],
              ].map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="hover:text-kinzo-teal transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-white mb-5 text-xs uppercase tracking-[0.18em]">
              Reach Us
            </h4>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3 text-white/55">
                <Phone size={14} className="text-kinzo-teal mt-0.5 shrink-0" />
                <a href="tel:+919492062113" className="hover:text-kinzo-teal transition-colors">
                  +91 94920 62113
                </a>
              </li>
              <li className="flex items-start gap-3 text-white/55">
                <Clock size={14} className="text-kinzo-teal mt-0.5 shrink-0" />
                <span>Mon to Sat, 9 AM to 6 PM</span>
              </li>
              <li className="flex items-start gap-3 text-white/55">
                <Mail size={14} className="text-kinzo-teal mt-0.5 shrink-0" />
                <a
                  href="mailto:care@healthconnectors.in"
                  className="hover:text-kinzo-teal transition-colors break-all"
                >
                  care@healthconnectors.in
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <a
                href="https://wa.me/919492062113"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm bg-[#25D366] text-white px-4 py-2.5 rounded-lg hover:bg-[#1ebe57] transition-colors font-medium"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.535 5.858L.057 23.69a.75.75 0 0 0 .92.92l5.833-1.478A11.946 11.946 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.9 0-3.68-.513-5.21-1.41l-.374-.217-3.857.978.997-3.75-.237-.388A9.967 9.967 0 0 1 2 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
                </svg>
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/[0.07]">
        <div className="container-kinzo px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/30">
          <span>© {new Date().getFullYear()} KinZo Care. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-white/60 transition-colors">Privacy Policy</Link>
            <Link href="/terms"   className="hover:text-white/60 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
