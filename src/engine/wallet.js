// The player's balance. Live: as last reported by the game server (the server
// owns the wallet). Demo: a practice balance kept in this page only.
let balance = null;
let currency = '';
let demo = false;
const r2 = (n) => Math.round(n * 100) / 100;
const listeners = new Set();

function emit() {
  listeners.forEach((l) => l());
}

export const wallet = {
  get: () => balance,
  currency: () => currency,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(value) {
    if (value === null || value === undefined) return;
    const n = Number(value);
    if (!Number.isFinite(n) || n === balance) return;
    balance = n;
    emit();
  },
  setCurrency(c) {
    currency = c || '';
    emit();
  },
  isDemo: () => demo,
  startDemo(amount) {
    demo = true;
    balance = amount;
    currency = 'DEMO';
    emit();
  },
  debit(amount) {
    amount = r2(amount);
    if (amount <= 0 || balance === null || amount > balance + 1e-9) return false;
    balance = r2(balance - amount);
    emit();
    return true;
  },
  credit(amount) {
    balance = r2((balance ?? 0) + amount);
    emit();
  },
};
