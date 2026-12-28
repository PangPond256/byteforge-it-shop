// ตรวจฟอร์ม: rules = { ชื่อช่อง: (ค่า, ทุกค่า) => ข้อความเตือน หรือ '' }
import { useState } from 'react';

export function useFields(rules) {
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState(''); // ข้อความจากเซิร์ฟเวอร์
  const [tried, setTried] = useState(false);

  const read = (form) => Object.fromEntries(new FormData(form));
  const check = (data) => Object.fromEntries(Object.entries(rules)
    .map(([name, rule]) => [name, rule(data[name] ?? '', data)])
    .filter(([, message]) => message));

  return {
    errors,
    failure,
    missing: Object.keys(errors).length,
    // คืนข้อมูลเมื่อครบ ไม่ครบคืน null และพาไปช่องแรกที่ผิด
    submit(e) {
      e.preventDefault();
      const data = read(e.target);
      const found = check(data);
      setTried(true);
      setErrors(found);
      setFailure('');
      const [first] = Object.keys(found);
      if (first) e.target.elements[first].focus();
      return first ? null : data;
    },
    // หลังกดส่งแล้ว ข้อความเตือนหายทันทีเมื่อแก้ถูก
    input(e) {
      if (tried) setErrors(check(read(e.currentTarget)));
      setFailure('');
    },
    fail(message, field) {
      setFailure(message);
      if (field) setErrors({ [field]: message });
    },
    reset() {
      setTried(false);
      setErrors({});
      setFailure('');
    },
  };
}
