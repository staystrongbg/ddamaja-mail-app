'use client';

import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { KeyboardEvent, useRef, useState } from 'react';

interface RecipientInputProps {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

export function RecipientInput({ label, values, onChange, placeholder }: RecipientInputProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const addValue = (value: string) => {
    const trimmed = value.trim().toLowerCase();
    if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setInput('');
  };

  const removeValue = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addValue(input);
    }
    if (e.key === 'Backspace' && !input && values.length > 0) {
      removeValue(values.length - 1);
    }
  };

  const handleBlur = () => {
    if (input) addValue(input);
  };

  return (
    <div
      className={cn(
        'flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm ring-offset-background',
        'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
      )}
      onClick={() => inputRef.current?.focus()}
    >
      <span className="mr-1 text-xs font-medium text-gray-500">{label}</span>
      {values.map((v, i) => (
        <span
          key={i}
          className="flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200"
        >
          {v}
          <button
            type="button"
            onClick={() => removeValue(i)}
            className="ml-0.5 rounded-full p-0.5 hover:bg-blue-200 dark:hover:bg-blue-800"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        type="email"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={values.length === 0 ? (placeholder ?? 'Add recipients') : undefined}
        className="min-w-[120px] flex-1 border-0 bg-transparent p-0 text-sm outline-none placeholder:text-gray-400"
      />
    </div>
  );
}
