// German date labels for the Termine list, e.g. "So, 24. Jan. 2027, 11 Uhr"
// or "Sa, 30. Jan., 27. Feb. und 10. Apr. 2027, 11 Uhr".

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new Error(`Kein gültiges Datum: ${iso}`);
  }
  return { y, m, d, weekday: date.getUTCDay() };
};

export function dateLabel(dates, time) {
  const parts = dates.map(parse);
  const last = parts[parts.length - 1];
  const sameWeekday = parts.every((p) => p.weekday === parts[0].weekday);
  const days = parts.map((p, i) => {
    const year = i === parts.length - 1 || p.y !== last.y ? ` ${p.y}` : '';
    return `${p.d}. ${MONTHS[p.m - 1]}${year}`;
  });
  const list = days.length > 1 ? `${days.slice(0, -1).join(', ')} und ${days[days.length - 1]}` : days[0];
  return `${sameWeekday ? `${WEEKDAYS[parts[0].weekday]}, ` : ''}${list}${time ? `, ${time}` : ''}`;
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
