import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// ค่าจัดส่งของร้าน (null ระหว่างโหลด)
export function useShipping() {
  const [shipping, setShipping] = useState(null);
  useEffect(() => { api('/api/shipping').then(setShipping).catch(() => {}); }, []);
  return shipping;
}
