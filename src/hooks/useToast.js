import { useCallback, useState } from 'react';

let toastIdCounter = 1;

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (message, kind = 'success') => {
      const id = toastIdCounter++;
      setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
      setTimeout(() => dismiss(id), 3200);
    },
    [dismiss]
  );

  return { toasts, push, dismiss };
}
