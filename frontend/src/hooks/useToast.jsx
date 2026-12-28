import { useCallback, useEffect, useState } from 'react';

export function useToast() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  const toast = useCallback((m) => setMessage(m), []);
  return [message && <div className="toast" role="status">{message}</div>, toast];
}
