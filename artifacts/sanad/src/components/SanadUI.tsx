import { type CSSProperties, type ReactNode, useId } from 'react';
import { Bell, CarFront, Clock3, LockKeyhole, Moon, Sun, Wrench } from 'lucide-react';
import { type Language, type CopyKey, t } from '../i18n';

export function Card({ children, className = '', testId, style }: { children: ReactNode; className?: string; testId?: string; style?: CSSProperties }) {
  return <section data-testid={testId} className={`card ${className}`} style={style}>{children}</section>;
}

export function Tech({ language, children }: { language: Language; children: ReactNode }) {
  const id = useId().replace(/:/g, '');
  return <details className="tech" data-testid={`disclosure-technical-${id}`}><summary>{t(language, 'technical')}</summary><div style={{ paddingTop: 7 }}>{children}</div></details>;
}

export function SwitchRow({ language, label, checked, onChange, testId, help, locked = false }: {
  language: Language; label: string; checked: boolean; onChange: (next: boolean) => void; testId: string; help?: string; locked?: boolean;
}) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0' }}>
    <div><div style={{ fontWeight: 600 }}>{label}{locked && <span className="pill" style={{ marginInlineStart: 8, background: '#eaf2ed', color: '#517061' }}>{t(language, 'required')}</span>}</div>{help && <div style={{ color: 'hsl(var(--muted-foreground))', fontSize: 12, marginTop: 3 }}>{help}</div>}</div>
    <input aria-label={label} data-testid={testId} className="toggle" type="checkbox" checked={checked} disabled={locked} onChange={(event) => onChange(event.target.checked)} />
  </div>;
}

export function Header({ language, setLanguage, dark, setDark, logoTap }: {
  language: Language; setLanguage: (language: Language) => void; dark: boolean; setDark: (next: boolean) => void; logoTap: () => void;
}) {
  return <header style={{ height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 18px 6px' }}>
    <button onClick={logoTap} data-testid="button-logo-demo" aria-label={t(language, 'brand')} style={{ border: 0, background: 'transparent', display: 'flex', gap: 10, alignItems: 'center', color: 'inherit', padding: 0 }}>
      <span style={{ width: 42, height: 42, borderRadius: 15, display: 'grid', placeItems: 'center', color: 'white', background: 'linear-gradient(145deg,#0e3b30,#136b55)', fontSize: 22, fontWeight: 700 }}>س</span>
      <span style={{ textAlign: 'start', lineHeight: 1.2 }}><strong style={{ display: 'block', fontSize: 18 }}>{t(language, 'brand')}</strong><small style={{ color: 'hsl(var(--muted-foreground))', fontSize: 10 }}>{t(language, 'tagline')}</small></span>
    </button>
    <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
      <button className="icon-btn" data-testid="button-theme-toggle" aria-label={t(language, 'appearance')} onClick={() => setDark(!dark)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
      <button className="ghost-btn" data-testid="button-language-toggle" onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')} style={{ minHeight: 38, padding: '0 10px', fontSize: 12, borderRadius: 13 }}>{t(language, 'languageSwitch')}</button>
    </div>
  </header>;
}

export type Tab = 'home' | 'maintenance' | 'history' | 'privacy';
export function BottomNav({ language, tab, onChange }: { language: Language; tab: Tab; onChange: (tab: Tab) => void }) {
  const entries: { key: Tab; label: CopyKey; Icon: typeof CarFront }[] = [
    { key: 'home', label: 'home', Icon: CarFront }, { key: 'maintenance', label: 'maintenance', Icon: Wrench },
    { key: 'history', label: 'history', Icon: Clock3 }, { key: 'privacy', label: 'privacy', Icon: LockKeyhole },
  ];
  return <nav className="bottom-nav" aria-label={t(language, 'menu')} data-testid="navigation-bottom">
    {entries.map(({ key, label, Icon }) => <button key={key} className={tab === key ? 'active' : ''} data-testid={`nav-${key}`} onClick={() => onChange(key)}>
      <Icon size={19} strokeWidth={tab === key ? 2.4 : 1.8} /><span>{t(language, label)}</span>
    </button>)}
  </nav>;
}

export function Sheet({ children, onClose, testId, language }: { children: ReactNode; onClose: () => void; testId?: string; language?: Language }) {
  const locale = language ?? (document.documentElement.lang === 'en' ? 'en' : 'ar');
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} data-testid={testId || 'modal-backdrop'}>
    <section className="sheet" role="dialog" aria-modal="true"><button className="sheet-handle" aria-label={t(locale, 'close')} data-testid="button-close-sheet" onClick={onClose} style={{ border: 0 }} />{children}</section>
  </div>;
}

export function Toast({ message }: { message: string }) {
  return <div className="toast" role="status" aria-live="polite" data-testid="status-toast">{message}</div>;
}

export function Source({ children, tone = 'measured' }: { children: ReactNode; tone?: 'measured' | 'estimate' | 'entered' | 'camera' }) {
  const colors = { measured: ['#e6f3ec', '#166444'], estimate: ['#fff2d5', '#8b6500'], entered: ['#edf0f2', '#52636b'], camera: ['#fbf0e3', '#895b23'] };
  const [background, color] = colors[tone];
  return <span className="pill" style={{ background, color, padding: '4px 8px', fontSize: 10 }} data-testid="badge-source">{children}</span>;
}

export function MiniButton({ children, onClick, testId, disabled = false }: { children: ReactNode; onClick: () => void; testId: string; disabled?: boolean }) {
  return <button className="ghost-btn" disabled={disabled} onClick={onClick} data-testid={testId} style={{ opacity: disabled ? .55 : 1 }}>{children}</button>;
}
