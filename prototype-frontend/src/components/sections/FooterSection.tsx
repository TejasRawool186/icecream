import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Snowfall } from '../hero/Snowfall';

interface FooterSectionProps {
  onGetStarted: () => void;
}

const NAV_COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '#problem', label: 'Comparison' },
      { href: '#ingestion', label: 'Ingestion' },
      { href: '#extraction', label: 'Extraction' },
      { href: '#studio', label: 'Learning Studio' },
    ],
  },
  {
    title: 'Explore',
    links: [
      { href: '#organization', label: 'Teams' },
      { href: '#architecture', label: 'Architecture' },
      { href: '#codebase', label: 'Codebase' },
      { href: '#journey', label: 'Onboarding Path' },
    ],
  },
];

export function FooterSection({ onGetStarted }: FooterSectionProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <footer
      aria-labelledby="footer-heading"
      className="relative overflow-hidden bg-[#06133B] text-[#F5FCFF]"
    >
      {/* Atmospheric Illustrated Winter Landscape + Subtle Contained Snowfall */}
      <div className="relative min-h-[580px] w-full flex flex-col justify-between">
        {!imageError ? (
          <picture className="pointer-events-none absolute inset-0 h-full w-full">
            <source srcSet="/winter/footer/snowy-fields.webp" type="image/webp" />
            <img
              src="/winter/footer/snowy-fields.png"
              alt="Atmospheric illustrated winter snowy landscape under a twilight starry sky"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover object-bottom select-none"
            />
          </picture>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07194D] via-[#153D8A] to-[#B8EDFF]"
          />
        )}

        {/* Measured Twilight Atmosphere Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07194D] via-[#07194D]/40 to-[#06133B]/88"
        />

        {/* Subtle Atmospheric Snowfall inside the Winter Finale */}
        <Snowfall contained density="normal" />

        {/* Prominent Minimal CTA */}
        <div className="relative z-20 mx-auto w-full max-w-4xl px-4 pt-28 pb-20 sm:px-6 lg:px-8 text-center">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.2em] text-[#B8EDFF]">
            ICECREAM
          </p>
          <h2
            id="footer-heading"
            className="mx-auto mt-3 font-display text-[clamp(2.25rem,4.8vw,3.8rem)] font-extrabold leading-[1.04] tracking-[-0.03em] text-[#F5FCFF] drop-shadow-[0_4px_24px_rgba(6,19,59,0.75)] text-balance"
          >
            Ready before your first commit.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base sm:text-lg text-[#F5FCFF]/90 drop-shadow-[0_2px_12px_rgba(6,19,59,0.7)]">
            Get the scoop on your new project.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FFB84E] px-7 py-3 text-sm sm:text-base font-bold text-[#07194D] transition-all duration-150 hover:bg-[#ffc773] active:scale-[0.98] whitespace-nowrap cursor-pointer shadow-[0_14px_34px_rgba(6,19,59,0.45)]"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href="#top"
              className="inline-flex min-h-[48px] items-center rounded-xl border border-[#B8EDFF]/40 bg-[#06133B]/65 px-5 py-3 text-sm font-semibold text-[#F5FCFF] backdrop-blur-sm transition-colors hover:bg-[#06133B]/85 whitespace-nowrap"
            >
              Back to Top
            </a>
          </div>
        </div>

        {/* Quiet Minimal Footer Navigation */}
        <div className="relative z-20 border-t border-[#B8EDFF]/18 bg-[#06133B]/85 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-8 md:flex-row">
              <div className="max-w-xs">
                <a
                  href="#top"
                  className="font-display text-lg font-extrabold tracking-tight text-[#F5FCFF]"
                >
                  ICECREAM
                </a>
                <p className="mt-2 text-xs leading-relaxed text-[#B8EDFF]/75">
                  Knowledge extraction and interactive onboarding for product &amp; engineering teams.
                </p>
              </div>

              <div className="flex flex-wrap gap-12 sm:gap-16">
                {NAV_COLUMNS.map((col) => (
                  <div key={col.title}>
                    <h3 className="text-xs font-semibold text-[#64C8EF]">{col.title}</h3>
                    <ul className="mt-3 space-y-2 text-sm text-[#B8EDFF]">
                      {col.links.map((item) => (
                        <li key={item.href}>
                          <a
                            href={item.href}
                            className="transition-colors hover:text-[#F5FCFF] hover:underline underline-offset-4"
                          >
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#B8EDFF]/12 pt-6 text-xs text-[#B8EDFF]/65">
              <p>© {new Date().getFullYear()} ICECREAM · Interactive preview using sample data (Northstar Relay)</p>
              <a href="#top" className="hover:text-[#F5FCFF]">
                ICECREAM
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
