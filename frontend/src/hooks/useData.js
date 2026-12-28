import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// โหลดข้อมูลจาก API คืน [ข้อมูล, ฟังก์ชันโหลดใหม่]
export function useData(url, onError) {
  const [data, setData] = useState(null);
  const reload = useCallback(() => api(url).then(setData).catch(onError), [url, onError]);
  useEffect(() => { reload(); }, [reload]);
  return [data, reload];
}
