import { useState } from 'react';
import { useLiveMatch } from './useLiveMatch';
import { Auth, Predictions, Leaderboard, Chat, Ask, Summary } from './Panels';
import WicketAlerts from './WicketAlerts';

const TABS = ['Commentary', 'Predict', 'Ask', 'Leaderboard', 'Chat'];

const label = (b) =>
  b.wicket ? 'W' : b.extraType === 'wide' ? 'Wd' : b.extraType ? 'Nb' : b.runs;

export default function App() {
  const { balls, messages, status } = useLiveMatch();
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [authMode, setAuthMode] = useState(null); // null, 'login' or 'signup'
  const [tab, setTab] = useState('Commentary');
  const last = balls[0];

  const login = (t) => {
    localStorage.setItem('token', t);
    setToken(t);
    setAuthMode(null);
  };
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  const needLogin = <p className="card">Please log in or register to use this.</p>;

  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <span className={`status ${status}`} role="status">{status}</span>
        <div>
          {token ? (
            <button onClick={logout}>Log out</button>
          ) : (
            <>
              <button onClick={() => setAuthMode('login')}>Log in</button>
              <button onClick={() => setAuthMode('signup')}>Register</button>
            </>
          )}
        </div>
      </header>

      {!token && authMode && (
        <Auth
          key={authMode}
          signup={authMode === 'signup'}
          onLogin={login}
          onClose={() => setAuthMode(null)}
        />
      )}

      {!last ? (
        <p className="card">
          {status === 'reconnecting' ? "Can't reach the server. Retrying…" : 'Loading match…'}
        </p>
      ) : (
        <section className="card score" aria-live="polite">
          <h2>{last.battingTeam}</h2>
          <p className="runs">
            {last.score.runs}/{last.score.wickets} <small>({last.score.overs} ov)</small>
          </p>
          <p>
            Run rate {last.score.runRate}
            {last.score.target && ` · Target ${last.score.target}`}
          </p>
        </section>
      )}

      {token && <WicketAlerts token={token} />}
      <nav className="tabs" aria-label="Match features">
        {TABS.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>

      <div hidden={tab !== 'Commentary'}>
        <Summary />
        <section className="card">
          <h2>Ball by ball</h2>
          <ul className="feed" tabIndex="0" aria-label="Ball by ball">
            {balls.length === 0 && <li>Waiting for the next ball…</li>}
            {balls.map((b) => (
              <li key={b.seq}>
                <span className="chip">{label(b)}</span>
                <span>
                  <strong>{b.over - 1}.{b.ball}</strong> {b.commentary}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div hidden={tab !== 'Predict'}>
        {token ? <Predictions token={token} /> : needLogin}
      </div>
      <div hidden={tab !== 'Ask'}>
        {token ? <Ask token={token} /> : needLogin}
      </div>
      <div hidden={tab !== 'Leaderboard'}>
        <Leaderboard />
      </div>
      <div hidden={tab !== 'Chat'}>
        <Chat token={token} messages={messages} status={status} />
      </div>
    </main>
  );
}