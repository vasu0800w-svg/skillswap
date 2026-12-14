export function formatWhen(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatCredits(amount) {
  const noun = Math.abs(amount) === 1 ? "Credit" : "Credits";
  return `${amount} ${noun}`;
}

export function formatSignedCredits(amount) {
  const sign = amount > 0 ? "+" : "";
  return `${sign}${amount} credits`;
}

export function formatRating(rating, reviewCount) {
  if (!reviewCount) return null;
  return (Math.round(rating * 10) / 10).toFixed(1);
}

export function nameOf(members, id) {
  return members.find((member) => member.id === id)?.name ?? "Member";
}

export function memberOptionLabel(member, balance) {
  const credits = `${balance} Credit${balance === 1 ? "" : "s"}`;
  if (member.subtitle) return `${member.name} (${member.subtitle}) • ${credits}`;
  return `${member.name} • ${credits}`;
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function ledgerToCsv(ledger) {
  const header = ["Date & Time", "Session / Activity", "Type", "Amount", "Status"];
  const rows = ledger.map((entry) => [
    formatWhen(entry.dateTime),
    entry.activity,
    entry.type,
    formatSignedCredits(entry.amount),
    entry.status,
  ]);
  return [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
}

export function downloadText(filename, text, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([`\uFEFF${text}`], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
