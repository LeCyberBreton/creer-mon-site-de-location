import { useEffect, useRef, useState } from 'preact/hooks';
import { Commune } from './commune';
import { Home } from './home';
import { useNewVersion } from './update';

const COMMUNE = '#commune';

// The address changes with the screen, so the phone's own "back" works.
export function App() {
  const [screen, setScreen] = useState(location.hash);
  const [commune, setCommune] = useState('');
  const opened = useRef(false);
  // An answer is only kept in this page: opening it again would lose it.
  useNewVersion(screen === COMMUNE || commune !== '');

  useEffect(() => {
    const onChange = () => setScreen(location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  // Screen readers announce the new screen, which starts at its top.
  useEffect(() => {
    document.title = screen === COMMUNE ? 'Votre commune : Sitoloc' : 'Sitoloc : créez le site de votre location';
    if (opened.current) {
      scrollTo(0, 0);
      document.querySelector('h1')?.focus();
    }
    opened.current = true;
  }, [screen]);

  if (screen === COMMUNE) {
    return (
      <Commune
        value={commune}
        onAnswer={(answer) => {
          setCommune(answer);
          location.hash = '';
        }}
      />
    );
  }
  return <Home done={0} commune={commune} onStart={() => (location.hash = COMMUNE)} />;
}
