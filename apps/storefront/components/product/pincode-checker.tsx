'use client';
import { useState } from 'react';

type CheckResult = 'available' | 'invalid' | null;

export function PincodeChecker() {
  const [pincode, setPincode] = useState('');
  const [result, setResult] = useState<CheckResult>(null);

  function handleCheck() {
    if (!/^\d{6}$/.test(pincode)) {
      setResult('invalid');
      return;
    }
    setResult('available');
  }

  return (
    <div>
      <p
        className="text-sm font-medium mb-2"
        style={{ color: 'var(--color-text)' }}
      >
        Check Delivery
      </p>
      <div className="flex items-center gap-2">
        <div
          className="flex items-center border rounded px-2 gap-2"
          style={{ borderColor: '#d1d5db' }}
        >
          {/* Location pin icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="w-4 h-4 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            style={{ color: 'var(--color-muted)' }}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Enter Pincode"
            value={pincode}
            maxLength={6}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, ''));
              setResult(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCheck();
            }}
            className="py-2 text-sm outline-none w-36 bg-transparent"
            style={{ color: 'var(--color-text)' }}
          />
        </div>
        <button
          onClick={handleCheck}
          className="px-4 py-2 text-sm font-medium rounded border transition-colors hover:bg-gray-50"
          style={{ borderColor: '#d1d5db', color: 'var(--color-text)' }}
        >
          Check
        </button>
      </div>

      {result === 'available' && (
        <p className="mt-2 text-sm text-green-600">
          Delivery available for this pincode.
        </p>
      )}
      {result === 'invalid' && (
        <p className="mt-2 text-sm text-red-600">
          Please enter a valid 6-digit pincode.
        </p>
      )}
    </div>
  );
}
