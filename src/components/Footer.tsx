import type { Content } from '../lib/types';
import { WRAP, displayDomain } from '../lib/content';
import { BrandMark } from './Brand';
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from './BrandIcons';

export default function Footer({ content }: { content: Content }) {
  const { brand, contact, footer } = content;
  const social = 'grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition-colors hover:border-white hover:bg-white hover:text-graphite';

  return (
    <footer className="border-t border-white/10 bg-graphite pb-28 pt-12 text-white">
      <div className={`${WRAP} flex flex-col gap-10 md:flex-row md:items-end md:justify-between`}>
        <div className="min-w-0">
          <BrandMark content={content} imgClass="h-20 sm:h-24" />
          {brand.slogan && <p className="mt-5 font-display text-xl italic text-white/90">{brand.slogan}</p>}
          {brand.tagline && <p className="mt-2 text-[0.7rem] font-medium uppercase tracking-[0.28em] text-white/55">{brand.tagline}</p>}
        </div>
        <div className="flex flex-col gap-5 md:items-end">
          {brand.site_url && (
            <a href={brand.site_url} target="_blank" rel="noopener noreferrer" className="text-lg font-medium underline decoration-white/30 underline-offset-[6px] transition-colors hover:decoration-white">
              {displayDomain(brand.site_url)}
            </a>
          )}
          <div className="flex gap-3">
            {contact.whatsapp_url && (
              <a href={contact.whatsapp_url} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${contact.whatsapp_label}`} className={social}>
                <WhatsAppIcon className="size-[1.15rem]" />
              </a>
            )}
            {contact.facebook_url && (
              <a href={contact.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={social}>
                <FacebookIcon className="size-5" />
              </a>
            )}
            {contact.instagram_url && (
              <a href={contact.instagram_url} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${contact.instagram_label}`} className={social}>
                <InstagramIcon className="size-[1.15rem]" />
              </a>
            )}
          </div>
        </div>
      </div>
      <div className={`${WRAP} mt-10`}>
        <div className="flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.name}
            {footer.note ? ` · ${footer.note}` : ''}
          </p>
        </div>
      </div>
    </footer>
  );
}
