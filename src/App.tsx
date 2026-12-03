import { useEffect, useState } from 'react';
import { ArrowUpRight, Briefcase, Github, GraduationCap, Mail, MapPin, MessageCircle, Moon, Phone, Star, Sun } from 'lucide-react';
import me from '../me.json';
import type { Profile } from './answers';
import Chat from './Chat';

const profile = me as Profile;
const first = profile.nickname || profile.name.split(' ')[0];
const initials = profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('');

interface Repo { name: string; description: string; url: string; homepage: string; language: string; stars: number; updatedAt: string }

const since = (iso: string) => {
  const d = Math.round((Date.now() - Date.parse(iso)) / 86400e3);
  return d < 1 ? 'today' : d < 30 ? `${d}d ago` : d < 365 ? `${Math.round(d / 30)}mo ago` : `${Math.round(d / 365)}y ago`;
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="rise py-12 sm:py-16">
      <h2 className="mb-6 text-sm font-semibold uppercase tracking-[.12em] text-primary">{title}</h2>
      {children}
    </section>
  );
}

export default function App() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [chatOpen, setChatOpen] = useState(false);
  const [repos, setRepos] = useState<Repo[] | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);
  useEffect(() => {
    fetch('/api/github').then((r) => (r.ok ? r.json() : [])).then((x) => setRepos(Array.isArray(x) ? x : [])).catch(() => setRepos([]));
  }, []);

  const github = profile.links.find((l) => /github/i.test(l.url));
  const featured = new Set(profile.projects.map((p) => p.name.toLowerCase()));
  const moreRepos = (repos || []).filter((r) => !featured.has(r.name.toLowerCase())).slice(0, 6);

  return (
    <div className="min-h-svh">
      {/* Top app bar */}
      <header className="sticky top-0 z-30 border-b border-outline-variant/60 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:px-6">
          <a href="#top" className="flex items-center gap-3 font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">{initials}</span>
            <span className="hidden sm:inline">{profile.name}</span>
          </a>
          <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Sections">
            {[['About', '#about'], ['Projects', '#projects'], ['Experience', '#experience'], ['Contact', '#contact']].map(([l, h]) => (
              <a key={h} href={h} className="state rounded-full px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface">{l}</a>
            ))}
          </nav>
          <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? 'Light theme' : 'Dark theme'} className="state ml-auto flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant md:ml-1">
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Hero */}
        <section className="rise pb-6 pt-14 sm:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full bg-tertiary-container px-3 py-1.5 text-xs font-semibold text-on-tertiary-container">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Open to work
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
            Hi, I&apos;m {first}. <span className="text-primary">{profile.profession}.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-on-surface-variant">{profile.overview}</p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-on-surface-variant"><MapPin size={16} />{profile.location}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => setChatOpen(true)} className="state inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary shadow-md">
              <MessageCircle size={18} /> Ask me anything
            </button>
            <a href={`mailto:${profile.email}`} className="state inline-flex h-12 items-center gap-2 rounded-full bg-secondary-container px-6 text-sm font-semibold text-on-secondary-container">
              <Mail size={18} /> Email me
            </a>
            {github && (
              <a href={github.url} target="_blank" rel="noopener noreferrer" className="state inline-flex h-12 items-center gap-2 rounded-full border border-outline px-6 text-sm font-semibold text-primary">
                <Github size={18} /> GitHub
              </a>
            )}
          </div>
        </section>

        <Section id="about" title="About">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-surface-low p-6">
              <p className="leading-relaxed text-on-surface-variant">{profile.availability}</p>
            </div>
            <div className="rounded-3xl bg-surface-low p-6">
              <h3 className="mb-3 text-sm font-semibold">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.flatMap((s) => s.split(/,\s*|:\s*/)).filter((x) => x.length < 30).slice(0, 18).map((s) => (
                  <span key={s} className="rounded-lg border border-outline-variant px-3 py-1.5 text-xs font-medium text-on-surface-variant">{s}</span>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section id="projects" title="Projects">
          <div className="grid gap-4 sm:grid-cols-2" data-testid="projects">
            {profile.projects.map((p, i) => (
              <article key={p.name} className="rise flex flex-col rounded-3xl bg-surface-container p-6 transition-shadow hover:shadow-lg" style={{ animationDelay: `${i * 60}ms` }}>
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className="mt-2 flex-1 leading-relaxed text-on-surface-variant">{p.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.stack.split(/,\s*/).map((t) => <span key={t} className="rounded-full bg-primary-container px-2.5 py-1 text-[11px] font-semibold text-on-primary-container">{t}</span>)}
                </div>
                {p.url && (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="state -ml-3 mt-4 inline-flex h-10 items-center gap-1 self-start rounded-full px-3 text-sm font-semibold text-primary">
                    Visit <ArrowUpRight size={16} />
                  </a>
                )}
              </article>
            ))}
          </div>

          {moreRepos.length > 0 && (
            <>
              <h3 className="mb-4 mt-10 flex items-center gap-2 text-base font-semibold"><Github size={18} /> More on GitHub</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="repos">
                {moreRepos.map((r) => (
                  <a key={r.name} href={r.homepage || r.url} target="_blank" rel="noopener noreferrer" className="state flex flex-col rounded-2xl border border-outline-variant p-4">
                    <span className="font-semibold">{r.name.replace(/[-_]+/g, ' ')}</span>
                    <span className="mt-1 line-clamp-2 flex-1 text-sm text-on-surface-variant">{r.description || 'No description yet.'}</span>
                    <span className="mt-3 flex items-center gap-3 text-xs text-on-surface-variant">
                      {r.language && <span>{r.language}</span>}
                      {r.stars > 0 && <span className="inline-flex items-center gap-1"><Star size={12} />{r.stars}</span>}
                      <span className="ml-auto">Updated {since(r.updatedAt)}</span>
                    </span>
                  </a>
                ))}
              </div>
            </>
          )}
        </Section>

        <Section id="experience" title="Experience & education">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ...profile.experience.map((e) => ({ icon: Briefcase, title: e.title, at: e.company, when: e.year, details: e.details })),
              ...profile.education.map((e) => ({ icon: GraduationCap, title: e.degree, at: e.institution, when: e.years, details: e.details })),
            ].map((x) => (
              <div key={x.title + x.at} className="flex gap-4 rounded-3xl bg-surface-low p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-container text-on-secondary-container"><x.icon size={20} /></span>
                <div>
                  <h3 className="font-semibold leading-snug">{x.title}</h3>
                  <p className="text-sm text-on-surface-variant">{x.at} · {x.when}</p>
                  {x.details && <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{x.details}</p>}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="contact" title="Contact">
          <div className="rounded-[2rem] bg-primary-container p-8 text-on-primary-container sm:p-12">
            <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">Let&apos;s work together.</h3>
            <p className="mt-2 max-w-xl opacity-80">The quickest way to reach me is email. I usually reply within a day.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={`mailto:${profile.email}`} className="state inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary"><Mail size={18} />{profile.email}</a>
              {profile.phone && <a href={`tel:${profile.phone.split('/')[0].replace(/\s/g, '')}`} className="state inline-flex h-12 items-center gap-2 rounded-full border border-current/30 px-6 text-sm font-semibold"><Phone size={18} />{profile.phone.split('/')[0].trim()}</a>}
            </div>
          </div>
        </Section>
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-28 pt-4 text-sm text-on-surface-variant sm:px-6">© {new Date().getFullYear()} {profile.name}</footer>

      {/* Chat button */}
      {!chatOpen && (
        <button type="button" onClick={() => setChatOpen(true)} data-testid="chat-fab" className="state fixed bottom-5 right-5 z-40 inline-flex h-14 items-center gap-2 rounded-2xl bg-primary-container px-5 font-semibold text-on-primary-container shadow-xl">
          <MessageCircle size={20} /> Ask me
        </button>
      )}
      {chatOpen && <Chat profile={profile} onClose={() => setChatOpen(false)} />}
    </div>
  );
}
