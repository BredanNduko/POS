const number = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });
export const amount = (value) => number.format(Number(value));
export const money = (value) => `KES ${amount(value)}`;
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const dateTime = (value) =>
  new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
