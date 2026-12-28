// แถบขั้นตอน: ขั้นที่ผ่านแล้วและขั้นปัจจุบันถูกเน้น
export default function Steps({ labels, current }) {
  return (
    <ol className="steps">
      {labels.map((label, i) => (
        <li key={label} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
          {label}
        </li>
      ))}
    </ol>
  );
}
