import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

// โหลดข้อมูลจาก API คืน [ข้อมูล, ฟังก์ชันโหลดใหม่]
export function useData(url, onError) {
  const [data, setData] = useState(null);
  const latest = useRef(0);
  // คำตอบของคำขอเก่าที่มาช้า (เช่น ตอนพิมพ์ค้นหา) ต้องไม่ทับข้อมูลใหม่
  const reload = useCallback(() => {
    const call = ++latest.current;
    return api(url).then((result) => { if (call === latest.current) setData(result); }).catch(onError);
  }, [url, onError]);
  useEffect(() => { reload(); }, [reload]);
  return [data, reload];
}
