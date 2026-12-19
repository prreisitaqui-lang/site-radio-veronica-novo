import { useEffect, useState } from 'react';
import { getSession, signOut as endSession, subscribe, type AdminSession } from '../lib/session';
import Login from '../admin/Login';
import Panel from '../admin/Panel';

export default function Admin() {
  const [session, setSession] = useState<AdminSession | null>(getSession);
  const [notice, setNotice] = useState('');

  useEffect(() => subscribe(setSession), []);

  useEffect(() => {
    // O painel usa sempre a paleta padrão e nunca deve ser indexado por buscadores.
    const root = document.documentElement.style;
    ['--color-brand', '--color-deep', '--color-live', '--color-graphite'].forEach((v) => root.removeProperty(v));
    const previous = document.title;
    document.title = 'Painel · Rádio Verônica';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = previous;
      robots.remove();
    };
  }, []);

  const signOut = (message = '') => {
    setNotice(message);
    void endSession();
  };

  if (!session) return <Login notice={notice} />;

  return <Panel key={session.email} email={session.email} onSignOut={signOut} />;
}
