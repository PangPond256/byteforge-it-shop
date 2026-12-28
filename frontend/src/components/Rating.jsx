import { useLang } from '../i18n.jsx';

export const stars = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

export function Rating({ value, count }) {
  const { t } = useLang();
  if (!count) return null;
  return (
    <div className="rating" aria-label={t(`คะแนน ${value} จาก 5 (${count} รีวิว)`, `Rated ${value} of 5 (${count} reviews)`)}>
      <span aria-hidden="true">{stars(value)}</span> <small>{value} ({count})</small>
    </div>
  );
}
