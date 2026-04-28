// Web Push subscription helpers for Shadow soft notifications + letters.
// All functions are best-effort — failures fall back silently.

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
};

export const pushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

export const getRegistration = async () => {
  if (!pushSupported()) return null;
  try {
    return (await navigator.serviceWorker.ready) || null;
  } catch {
    return null;
  }
};

export const getCurrentSubscription = async () => {
  const reg = await getRegistration();
  if (!reg) return null;
  return reg.pushManager.getSubscription();
};

export const requestPermissionAndSubscribe = async (frequency, userName) => {
  if (!pushSupported()) throw new Error('Push not supported on this device');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Permission denied');

  const reg = await getRegistration();
  if (!reg) throw new Error('Service worker not ready');

  // Get VAPID key
  const res = await fetch(`${API}/push/vapid-public-key`);
  const { publicKey } = await res.json();

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const body = {
    user_name: userName || null,
    subscription: sub.toJSON(),
    frequency,
  };
  await fetch(`${API}/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  localStorage.setItem('shadow-push-frequency', frequency);
  localStorage.setItem('shadow-push-endpoint', sub.endpoint);
  return sub;
};

export const setFrequency = async (frequency) => {
  const sub = await getCurrentSubscription();
  if (!sub) return;
  await fetch(`${API}/push/frequency`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint, frequency }),
  });
  localStorage.setItem('shadow-push-frequency', frequency);
};

export const unsubscribe = async () => {
  const sub = await getCurrentSubscription();
  if (!sub) return;
  await fetch(`${API}/push/unsubscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  });
  await sub.unsubscribe();
  localStorage.removeItem('shadow-push-endpoint');
  localStorage.setItem('shadow-push-frequency', 'off');
};

export const checkForLetter = async (userName) => {
  const sub = await getCurrentSubscription();
  const params = new URLSearchParams();
  if (sub) params.set('endpoint', sub.endpoint);
  if (userName) params.set('user_name', userName);
  const res = await fetch(`${API}/letter/check?${params.toString()}`);
  if (!res.ok) return { has_letter: false };
  return res.json();
};
