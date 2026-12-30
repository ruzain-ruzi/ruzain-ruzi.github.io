/**
 * A tiny offline-first queue. The payment is written to this browser before
 * anything else happens, so a reload while offline loses nothing. Sending is
 * simulated: no data leaves the page.
 */
interface Payment { id: number; at: string; sent: boolean }
interface State { next: number; payments: Payment[] }
const KEY = 'ruzain.payments';

function load(): State {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object' && 'payments' in raw && Array.isArray(raw.payments) && 'next' in raw && typeof raw.next === 'number') {
      const payments = (raw.payments as unknown[]).filter((t): t is Payment => !!t && typeof t === 'object' && typeof (t as Payment).id === 'number' && typeof (t as Payment).at === 'string' && typeof (t as Payment).sent === 'boolean');
      return { next: raw.next, payments };
    }
  } catch { /* Private mode or damaged data: start fresh. */ }
  return { next: 101, payments: [] };
}
export class Queue extends EventTarget {
  private state = load(); private timer = 0; online = true;
  get payments(): readonly Payment[] { return this.state.payments; }
  get waiting(): number { return this.state.payments.filter(t => !t.sent).length; }
  pay(): void {
    this.state.payments.push({ id: this.state.next++, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), sent: false });
    // Keep the list short, but never drop a payment that has not been sent.
    while (this.state.payments.length > 40) { const i = this.state.payments.findIndex(t => t.sent); if (i < 0) break; this.state.payments.splice(i, 1); }
    this.commit(); this.sync();
  }
  setOnline(online: boolean): void { this.online = online; if (!online) { clearTimeout(this.timer); this.timer = 0; } this.changed(); this.sync(); }
  private sync(): void {
    if (this.timer || !this.online || !this.waiting) return;
    this.timer = window.setTimeout(() => { this.timer = 0; if (!this.online) return; const t = this.state.payments.find(x => !x.sent); if (t) { t.sent = true; this.commit(); this.dispatchEvent(new Event('sent')); } this.sync(); }, 420);
  }
  private commit(): void { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch { /* Still works for this visit. */ } this.changed(); }
  private changed(): void { this.dispatchEvent(new Event('change')); }
}

export function mountDemo(queue: Queue): void {
  const get = (id: string): HTMLElement => document.getElementById(id)!;
  const list = get('payments'), count = get('count'), signal = get('signal'), toggle = get('signal-switch') as HTMLInputElement;
  const render = (): void => {
    list.replaceChildren(...queue.payments.slice(-3).reverse().map(t => {
      const li = document.createElement('li'); li.className = t.sent ? 'sent' : '';
      for (const [tag, text] of [['b', `#${t.id}`], ['time', t.at], ['span', t.sent ? 'Sent' : 'Saved here']]) { const el = document.createElement(tag); el.textContent = text; li.append(el); }
      return li;
    }));
    const n = queue.waiting;
    count.textContent = !queue.payments.length ? 'No payments yet.' : n ? `${n} ${n === 1 ? 'payment' : 'payments'} ${queue.online ? 'sending' : 'waiting for a connection'}.` : 'Every payment has been sent.';
    signal.querySelector('b')!.textContent = queue.online ? 'Online' : 'Offline'; toggle.checked = queue.online;
    document.documentElement.classList.toggle('offline', !queue.online);
  };
  queue.addEventListener('change', render); render();
  get('pay').addEventListener('click', () => queue.pay()); toggle.addEventListener('change', () => queue.setOnline(toggle.checked)); queue.setOnline(true);
}
