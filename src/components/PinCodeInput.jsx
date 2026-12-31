// Lucian UX/UI Prompt #406 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#406
import { useEffect, useRef, useState } from 'react';
import './PinCodeInput.css';

const EMPTY_PIN = ['', '', '', '', '', ''];

export default function PinCodeInput({ onVerify, onSuccess }) {
  const [digits, setDigits] = useState(EMPTY_PIN);
  const [status, setStatus] = useState('idle');
  const [announcement, setAnnouncement] = useState('');
  const [feedback, setFeedback] = useState('');
  const inputs = useRef([]);
  const timeout = useRef(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(timeout.current);
    };
  }, []);

  const focusInput = (index) => {
    if (index >= 0 && inputs.current[index]) {
      inputs.current[index].focus({ preventScroll: true });
    }
  };

  const validate = async (nextDigits) => {
    setStatus('checking');
    try {
      const isValid = await onVerify(nextDigits.join(''));
      if (!mounted.current) return;

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isValid) {
        setStatus('success');
        setAnnouncement('Đã xác minh');
        timeout.current = window.setTimeout(onSuccess, reducedMotion ? 300 : 850);
        return;
      }

      setStatus('error');
      setAnnouncement('Mã PIN không đúng');
      setFeedback('Mã PIN không đúng.');
      timeout.current = window.setTimeout(() => {
        setDigits(EMPTY_PIN);
        setStatus('idle');
        setFeedback('');
        focusInput(0);
      }, reducedMotion ? 300 : 700);
    } catch (error) {
      if (!mounted.current) return;
      const message =
        error instanceof Error ? error.message : 'Không thể xác minh PIN. Vui lòng thử lại.';
      setStatus('error');
      setAnnouncement(message);
      setFeedback(message);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      timeout.current = window.setTimeout(() => {
        setDigits(EMPTY_PIN);
        setStatus('idle');
        setFeedback('');
        focusInput(0);
      }, reducedMotion ? 300 : 700);
    }
  };

  const fillDigits = (index, text) => {
    const pastedDigits = String(text).replace(/\D/g, '').split('');
    if (status === 'checking' || status === 'success') return;
    window.clearTimeout(timeout.current);
    if (pastedDigits.length === 0) {
      if (String(text) === '') {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        setDigits(nextDigits);
        setStatus('idle');
      }
      return;
    }

    const start = pastedDigits.length >= 6 ? 0 : index;
    const nextDigits = [...digits];
    pastedDigits.forEach((digit, offset) => {
      if (start + offset < nextDigits.length) nextDigits[start + offset] = digit;
    });

    setDigits(nextDigits);
    setStatus('idle');
    setAnnouncement('');
    setFeedback('');
    const nextEmptyIndex = nextDigits.indexOf('');
    if (nextEmptyIndex === -1) {
      inputs.current[5]?.blur();
      validate(nextDigits);
    } else {
      focusInput(Math.max(nextEmptyIndex, Math.min(5, start + pastedDigits.length)));
    }
  };

  const handleKeyDown = (event, index) => {
    if (status === 'checking' || status === 'success') return;
    if (event.key === 'Backspace') {
      event.preventDefault();
      const nextDigits = [...digits];
      const target = nextDigits[index] ? index : index - 1;
      if (target >= 0) {
        nextDigits[target] = '';
        setDigits(nextDigits);
        setStatus('idle');
        setFeedback('');
        focusInput(target);
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      focusInput(index + 1);
    }
  };

  return (
    <div className="u406">
      <div className="u406-wrap">
        <div
          className={`u406-row ${status === 'error' ? 'is-err is-shake' : ''} ${
            status === 'checking' ? 'is-busy' : ''
          } ${status === 'success' ? 'is-merge' : ''}`}
          role="group"
          aria-label="Mã PIN gồm 6 chữ số"
          aria-busy={status === 'checking'}
        >
          {digits.map((digit, index) => (
            <div
              className={`u406-box ${digit ? 'is-fill' : ''} ${
                status === 'error' ? 'is-err' : ''
              }`}
              key={index}
              style={{
                '--i': index,
                '--mx': `${(2.5 - index) * 50}px`,
                '--d': `${Math.abs(2.5 - index) * 70}ms`,
              }}
            >
              <input
                ref={(element) => {
                  inputs.current[index] = element;
                }}
                className="u406-in"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                required={index === 0}
                aria-label={`Chữ số PIN thứ ${index + 1}`}
                aria-invalid={status === 'error'}
                value={digit}
                disabled={status === 'checking' || status === 'success'}
                onFocus={(event) => {
                  event.currentTarget.parentElement?.classList.add('is-cur');
                  event.currentTarget.select();
                }}
                onBlur={(event) => event.currentTarget.parentElement?.classList.remove('is-cur')}
                onChange={(event) => fillDigits(index, event.target.value)}
                onPaste={(event) => {
                  event.preventDefault();
                  fillDigits(index, event.clipboardData.getData('text'));
                }}
                onKeyDown={(event) => handleKeyDown(event, index)}
              />
              <span className={`u406-g ${digit ? 'is-pop' : ''}`} aria-hidden="true">
                {digit}
              </span>
            </div>
          ))}
        </div>
        <svg className="u406-ck" viewBox="0 0 60 60" aria-hidden="true">
          <circle cx="30" cy="30" r="30" />
          <path d="M18 30.5l8 8L42.5 22" />
        </svg>
      </div>
      {feedback && (
        <p className="mt-3 text-center text-xs text-danger-400" role="alert">
          {feedback}
        </p>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
