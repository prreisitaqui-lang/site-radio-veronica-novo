import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, Link2 } from 'lucide-react';
import type { Content } from '../lib/types';
import { WRAP, stripDots } from '../lib/content';
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from './BrandIcons';

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Navegadores antigos e Smart TVs
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

function ContactLink({ href, icon, label, value }: { href: string; icon: ReactNode; label: string; value: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-white/25 hover:bg-white/[0.08] sm:p-5"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-white transition-colors group-hover:bg-white group-hover:text-graphite">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.66rem] font-semibold uppercase tracking-[0.26em] text-white/50">{label}</span>
        <span className="mt-0.5 block truncate text-lg font-medium text-white">{value}</span>
      </span>
      <ArrowUpRight className="size-5 shrink-0 text-white/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
    </a>
  );
}

export default function ContactSection({ content }: { content: Content }) {
  const { contact, brand } = content;
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const shareUrl = brand.site_url || window.location.origin;
  const shareText = `${brand.name} – ${stripDots(brand.slogan)}. Ouça ao vivo: ${shareUrl}`;
  const hasContact = !!(contact.whatsapp_url || contact.facebook_url || contact.instagram_url);

  const onCopy = async () => {
    const ok = await copyText(shareUrl);
    setCopied(ok ? 'ok' : 'fail');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied('idle'), 2600);
  };

  const shareBtn =
    'inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-white/15 px-5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-graphite';

  return (
    <section id="contato" aria-labelledby="contato-titulo" className="relative z-20 -mt-10 scroll-mt-24 rounded-t-[2.5rem] bg-graphite py-16 text-white shadow-[0_-24px_60px_-34px_rgb(6_18_51/0.55)] sm:-mt-12 sm:rounded-t-[3rem] sm:py-20 lg:py-24">
      <div className={`${WRAP} grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16`}>
        {hasContact && (
          <div>
            <p className="flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-white/55">
              <span className="h-px w-8 bg-live" />
              Contato
            </p>
            <h2 id="contato-titulo" className="mt-3 font-display text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-none tracking-tight">
              Fale com a rádio
            </h2>
            <div className="mt-8 grid gap-3">
              {contact.whatsapp_url && (
                <ContactLink href={contact.whatsapp_url} icon={<WhatsAppIcon className="size-5" />} label="WhatsApp" value={contact.whatsapp_label || 'Enviar mensagem'} />
              )}
              {contact.facebook_url && (
                <ContactLink href={contact.facebook_url} icon={<FacebookIcon className="size-6" />} label="Facebook" value={contact.facebook_label || 'Nossa página'} />
              )}
              {contact.instagram_url && (
                <ContactLink href={contact.instagram_url} icon={<InstagramIcon className="size-5" />} label="Instagram" value={contact.instagram_label || 'Nosso perfil'} />
              )}
            </div>
          </div>
        )}

        <div className={hasContact ? 'lg:pt-[4.6rem]' : ''}>
          <div className="rounded-[1.75rem] border border-white/10 bg-black/25 p-6 sm:p-8">
            <h3 className="font-display text-2xl font-medium italic sm:text-3xl">Compartilhe</h3>
            <p className="mt-2 text-white/65">Envie a {brand.name} para quem também gosta de boa música.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className={shareBtn}>
                <WhatsAppIcon className="size-[1.1rem]" />
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={shareBtn}
              >
                <FacebookIcon className="size-5" />
                Facebook
              </a>
              <button type="button" onClick={onCopy} className={shareBtn}>
                {copied === 'ok' ? <Check className="size-[1.1rem]" aria-hidden="true" /> : <Link2 className="size-[1.1rem]" aria-hidden="true" />}
                {copied === 'ok' ? 'Link copiado' : 'Copiar link'}
              </button>
            </div>
            <p className="mt-4 min-h-5 break-all text-sm text-white/50" aria-live="polite">
              {copied === 'fail' ? `Não foi possível copiar. Selecione o endereço: ${shareUrl}` : shareUrl}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
