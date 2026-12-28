// สวิตช์เปิด/ปิดแบบไอคอน
export default function Switch({ on, label, onClick, name }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} className={on ? 'switch-toggle on' : 'switch-toggle'} onClick={onClick}>
      <span className="track" aria-hidden="true"><span className="knob">{on ? '✓' : '✕'}</span></span>
      {label}
    </button>
  );
}
