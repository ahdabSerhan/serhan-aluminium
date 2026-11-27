import { useEffect } from 'react';
import { Configurator } from './components/Configurator';
import { AddToProposal } from './components/Proposal';
import { ProposalView } from './components/ProposalView';
import { Stage } from './components/Stage';
import { LogoMark } from './components/Logo';
import { LOGO_NAME, LOGO_TAGLINE } from './config/business';
import { HomeView } from './components/HomeView';
import { useStore, VIEWS, type View } from './store';
import { useT, type Key } from './i18n';
import { decodeProposal, encodeProposal, isProposalHash } from './share';
import { showProposal } from './navigation';
import { scrollToTop, startSmoothScroll } from './smoothScroll';

const PROPOSAL_HASH = 'proposal';

const NAV: Record<View, Key> = { home: 'navHome', designer: 'navDesigner' };

function Header() {
  const t = useT();
  const { lang, view, setLang, setView } = useStore();
  return (
    <header className="header">
      <button type="button" className="brand" onClick={() => setView('home')}>
        <LogoMark />
        <span lang="he" dir="rtl">
          {LOGO_NAME}
          <small>{LOGO_TAGLINE}</small>
        </span>
      </button>
      <nav className="nav">
        {VIEWS.map((v) => (
          <button key={v} type="button" className="tab" aria-current={v === view ? 'page' : undefined} onClick={() => setView(v)}>
            {t(NAV[v])}
          </button>
        ))}
        <button type="button" className="chip" aria-label={lang === 'he' ? 'English' : 'עברית'} onClick={() => setLang(lang === 'he' ? 'en' : 'he')}>
          {lang === 'he' ? 'EN' : 'עב'}
        </button>
      </nav>
    </header>
  );
}

function DesignerView() {
  const t = useT();
  return (
    <main>
      <div className="product">
        <Stage />
        <section className="panel">
          <h1>{t('title')}</h1>
          <p className="lead">{t('lead')}</p>
          <Configurator />
        </section>
        <div className="summary">
          <AddToProposal />
        </div>
      </div>
      <ProposalView />
    </main>
  );
}

// Reads the address: a view name opens that view, a proposal code loads it.
function useHashRoute() {
  const { view, setView, loadShared } = useStore();

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1);
      if (isProposalHash(hash)) {
        // Skip the reload when the link was just created from these same items.
        const isOwnLink = encodeProposal(useStore.getState().items) === hash;
        const items = isOwnLink ? [] : decodeProposal(hash);
        if (items.length > 0) loadShared(items);
        showProposal();
      } else if (hash === PROPOSAL_HASH) {
        showProposal();
      } else if (VIEWS.includes(hash as View)) {
        setView(hash as View);
      }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [setView, loadShared]);

  // Keep the address in step when the visitor switches view.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const onProposal = view === 'designer' && (hash === PROPOSAL_HASH || isProposalHash(hash));
    if (hash !== view && !onProposal) window.location.hash = view;
    scrollToTop();
  }, [view]);
}

export function App() {
  const { lang, view } = useStore();
  useHashRoute();

  useEffect(() => startSmoothScroll(), []);

  // Keep the document direction in step with the chosen language.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, [lang]);

  return (
    <>
      <Header />
      {view === 'home' && <HomeView />}
      {view === 'designer' && <DesignerView />}
    </>
  );
}
