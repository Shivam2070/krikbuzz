import { useEffect, useState } from 'react';
import { api } from './api';

export default function WicketAlerts({ token }) {
  const [on, setOn] = useState(false);
  const [note, setNote] = useState('');
  const supported = 'serviceWorker' in navigator && 'PushManager' in window;

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setOn(Boolean(sub)));
  }, [supported]);

  async function toggle() {
    setNote('');
    try {
      await navigator.serviceWorker.register('/sw.js');
      const reg = await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription();

      if (on && old) {
        await api('/api/push/unsubscribe', { token, body: { endpoint: old.endpoint } });
        await old.unsubscribe();
        return setOn(false);
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        return setNote('Notifications are blocked in your browser.');
      }
      const { key } = await api('/api/push/key');
      const sub = old || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      await api('/api/push/subscribe', { token, body: sub.toJSON() });
      setOn(true);
    } catch (e) {
      setNote(e.message);
    }
  }

  if (!supported) return null;
  return (
    <p>
      <button onClick={toggle}>{on ? '🔕 Turn off wicket alerts' : '🔔 Wicket alerts'}</button>
      <span role="status">{note}</span>
    </p>
  );
}