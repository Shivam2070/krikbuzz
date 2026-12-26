import { useEffect, useState } from 'react';
import { API, WS } from './config';

export function useLiveMatch() {
  const [balls, setBalls] = useState([]);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let ws, timer;
    let stopped = false;
    let lastSeq = null;
    let delay = 1000;

    const retry = () => {
      if (stopped) return;
      setStatus('reconnecting');
      timer = setTimeout(connect, delay);
      delay = Math.min(delay * 2, 10000);
    };

    async function connect() {
      try {
        if (lastSeq === null) {
          const res = await fetch(`${API}/api/matches`);
          if (!res.ok) throw new Error('Failed');
          const { matches } = await res.json();
          lastSeq = Math.max(0, matches[0].lastSeq - 30);
        }
      } catch {
        return retry();
      }
      if (stopped) return;

      ws = new WebSocket(`${WS}/ws?matchId=demo&since=${lastSeq}`);
      ws.onopen = () => { delay = 1000; setStatus('live'); };
      ws.onclose = retry;
      ws.onmessage = ({ data }) => {
        const msg = JSON.parse(data);
        if (msg.type === 'ball') {
          if (msg.seq <= lastSeq) return;
          lastSeq = msg.seq; // used to catch up after a disconnect
          setBalls((prev) => [msg, ...prev].slice(0, 30));
        } else if (msg.type === 'commentary') {
          setBalls((prev) => prev.map((b) => (b.seq === msg.ballSeq ? { ...b, commentary: msg.text } : b)));
        } else if (msg.type === 'chat') {
          setMessages((prev) => [...prev, msg].slice(-50));
        }
      };
    }

    connect();
    return () => { stopped = true; clearTimeout(timer); ws?.close(); };
  }, []);

    const [saved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lastBalls')) || [];
    } catch {
      return [];
    }
  });
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    if (balls.length) localStorage.setItem('lastBalls', JSON.stringify(balls));
  }, [balls]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return {
    balls: balls.length ? balls : saved,
    messages,
    status: online ? status : 'offline',
  };
}