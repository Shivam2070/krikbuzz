import { useState } from 'react';
import { useLiveMatch } from './useLiveMatch';
import { Auth, Predictions, Leaderboard, Chat, Ask } from './Panels';

const label = (b) =>
  b.wicket ? 'W' : b.extraType === 'wide' ? 'Wd' : b.extraType ? 'Nb' : b.runs;

export default function App() {
  const { balls, messages, status } = useLiveMatch();
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [authMode, setAuthMode] = useState(null); // null, 'login' or 'signup'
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

  return (
    <main>
      <header>
        <h1>Krikbuzz Live</h1>
        <span className={`status ${status}`} role="status">{status}</span>
        <nav aria-label="Account">
          {token ? (
            <button onClick={logout}>Log out</button>
          ) : (
            <>
              <button onClick={() => setAuthMode('login')}>Log in</button>
              <button onClick={() => setAuthMode('signup')}>Register</button>
            </>
          )}
        </nav>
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
        <>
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

          <section className="card">
            <h2>Ball by ball</h2>
            <ul className="feed" tabIndex="0" aria-label="Ball by ball">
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
        </>
      )}

      {token ? (
        <>
          <Predictions token={token} />
          <Ask token={token} />
        </>
      ) : (
        <p className="card">Log in or register to predict, chat and ask the match.</p>
      )}
      <Leaderboard />
      <Chat token={token} messages={messages} status={status} />
    </main>
  );
}