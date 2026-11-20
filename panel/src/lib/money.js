/** An amount in rupees, Indian digit grouping: ₹1,23,456.78, or -₹6.01 when owed. */
export const rupees = (n, digits = 2) => {
  const v = Number(n || 0);
  const s = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${v < 0 ? '-' : ''}₹${s}`;
};
