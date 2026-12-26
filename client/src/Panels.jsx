import { useEffect, useState } from 'react';
import { api } from './api';

const BASE = '/api/matches/demo';

function usePoll(path, ms) {
  const [state, setState] = useState({ data: null, error: '' });
  useEffect(() => {
    const load = () =>
      api(path)
        .then((data) => setState({ data, error: '' }))
        .catch((e) => setState((s) => ({ ...s, error: e.message })));
    load();
    const timer = setInterval(load, ms);
    return () => clearInterval(timer);
  }, [path, ms]);
  return state;
}

export function Auth({ signup, onLogin, onClose }) {
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = Object.fromEntries(new FormData(e.target));
    try {
      const { token } = await api(`/api/auth/${signup ? 'signup' : 'login'}`, { body });
      onLogin(token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{signup ? 'Register' : 'Log in'}</h2>
      {signup && <input name="name" placeholder="Name" aria-label="Name" required />}
      <input name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input name="password" type="password" placeholder="Password" aria-label="Password" minLength="6" required />
      <button>{signup ? 'Register' : 'Log in'}</button>
      <button type="button" className="link" onClick={onClose}>Cancel</button>
      <p role="alert">{error}</p>
    </form>
  );
}

export function Predictions({ token }) {
  const { data: open, error } = usePoll(`${BASE}/predictions/open`, 3000);
  const [note, setNote] = useState('');

  async function predict(bucket) {
    try {
      await api(`${BASE}/predictions`, { token, body: { ...open, bucket } });
      setNote(`Saved ${bucket} for over ${open.over}`);
    } catch (e) {
      setNote(e.message);
    }
  }

  return (
    <section className="card">
      <h2>Runs in over {open?.over ?? '…'}?</h2>
      {['0-5', '6-10', '11+'].map((b) => (
        <button key={b} disabled={!open} onClick={() => predict(b)}>{b}</button>
      ))}
      <p role="status">{error || note}</p>
    </section>
  );
}

export function Leaderboard() {
  const { data, error } = usePoll(`${BASE}/leaderboard`, 5000);
  return (
    <section className="card">
      <h2>Leaderboard</h2>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data?.leaderboard.length === 0 && <p>No points yet. Make a prediction!</p>}
      <ol>
        {data?.leaderboard.map((r) => <li key={r.userId}>{r.name}: {r.points}</li>)}
      </ol>
    </section>
  );
}

function TextForm({ label, onSend }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSend(text);
      setText('');
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <input value={text} onChange={(e) => setText(e.target.value)} aria-label={label} placeholder={label} maxLength="200" required />
      <button disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
      <p role="alert">{error}</p>
    </form>
  );
}

export function Chat({ token, messages, status }) {
  const [history, setHistory] = useState([]);
  useEffect(() => {
    if (status === 'live') api(`${BASE}/chat`).then((d) => setHistory(d.messages)).catch(() => {});
  }, [status]);

  const all = [...history, ...messages.filter((m) => !history.some((h) => h._id === m.id))]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  async function send(text) {
    const { message } = await api(`${BASE}/chat`, { token, body: { text } });
    setHistory((h) => [...h, message]);
  }

  return (
    <section className="card">
      <h2>Fan chat</h2>
      <ul className="feed" tabIndex="0" aria-label="Chat messages">
        {all.length === 0 && <li>No messages yet.</li>}
        {all.slice().reverse().map((m) => <li key={m._id || m.id}><strong>{m.name}</strong> {m.text}</li>)}
      </ul>
            {token && <TextForm label="Say something" onSend={send} />}
    </section>
  );
}

export function Ask({ token }) {
  const [answer, setAnswer] = useState('');
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  async function ask(question) {
    const data = await api(`${BASE}/ask`, { token, body: { question } });
    setAnswer(data.answer);
    return data.answer;
  }

  function listen() {
    const mic = new Recognition();
    mic.lang = 'en-IN';
    setError('');
    setListening(true);
    mic.onresult = async (e) => {
      const question = e.results[0][0].transcript;
      setHeard(question);
      try {
        const reply = await ask(question);
        window.speechSynthesis?.speak(new SpeechSynthesisUtterance(reply));
      } catch (err) {
        setError(err.message);
      }
    };
    mic.onerror = () => setError('Could not hear you. Check microphone permission.');
    mic.onend = () => setListening(false);
    mic.start();
  }

  return (
    <section className="card">
      <h2>Ask the match</h2>
      <TextForm label="Who is the top scorer?" onSend={ask} />
      {Recognition ? (
        <button type="button" onClick={listen} disabled={listening}>
          {listening ? 'Listening…' : '🎤 Ask by voice'}
        </button>
      ) : (
        <p>Voice input isn't supported in this browser.</p>
      )}
      {heard && <p>You asked: {heard}</p>}
      <p role="status">{answer}</p>
      <p role="alert">{error}</p>
    </section>
  );
}

export function Summary() {
  const { data } = usePoll(`${BASE}/summary`, 10000);
  if (!data?.summary) return null;
  return (
    <section className="card">
      <h2>Innings summary: {data.summary.team}</h2>
      <ul>
        {data.summary.highlights.map((h) => <li key={h}>{h}</li>)}
      </ul>
    </section>
  );
}