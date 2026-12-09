'use client';

import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../lib/utils';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  triggerClassName?: string;
  variant?: 'light' | 'dark';
  searchable?: boolean;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  className,
  triggerClassName,
  variant = 'light',
  searchable = true,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDark = variant === 'dark';

  const filteredOptions = searchable && search.trim()
    ? options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()))
    : options;

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const idx = filteredOptions.findIndex((o) => o.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
      if (searchable) {
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    } else {
      setSearch('');
    }
  }, [open]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [search]);

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
    setSearch('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && filteredOptions[highlightedIndex]) {
      e.preventDefault();
      handleSelect(filteredOptions[highlightedIndex].value);
    }
  };

  return (
    <div className={cn('relative w-full', className)} ref={wrapperRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        style={{ transform: 'none' }}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-4 text-sm transition-colors focus:outline-none',
          isDark
            ? open
              ? 'border-[#d7ef00] bg-[#1b1a1a] text-[#f4f0e5] ring-2 ring-[#d7ef00]/20'
              : 'border-zinc-800 bg-zinc-950/70 text-zinc-100 hover:border-zinc-700'
            : open
              ? 'border-[#23251d] bg-[#fff9ed] text-[#23251d] ring-2 ring-[#23251d]/10'
              : 'border-[#24261e]/25 bg-[#fff9ed] text-[#23251d] hover:border-[#23251d]',
          triggerClassName
        )}
      >
        <span
          className={cn(
            'truncate',
            selectedOption
              ? isDark
                ? 'text-zinc-100 font-medium'
                : 'text-[#23251d] font-medium'
              : isDark
                ? 'text-zinc-500'
                : 'text-[#59594e]'
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 transition-transform duration-200',
            open && 'rotate-180',
            isDark ? 'text-zinc-400' : 'text-[#59594e]'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border shadow-2xl',
            isDark
              ? 'border-zinc-800 bg-[#1b1a1a] text-zinc-100'
              : 'border-[#24261e]/20 bg-[#fff9ed] text-[#23251d]'
          )}
        >
          {searchable && options.length > 6 && (
            <div
              className={cn(
                'flex items-center gap-2 border-b px-3.5',
                isDark ? 'border-zinc-800 bg-zinc-950/50' : 'border-[#24261e]/15 bg-[#f5f0e6]/70'
              )}
            >
              <Search className={cn('h-4 w-4 shrink-0', isDark ? 'text-zinc-500' : 'text-[#59594e]')} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search..."
                className={cn(
                  'h-10 w-full bg-transparent text-sm focus:outline-none',
                  isDark ? 'text-zinc-100 placeholder:text-zinc-500' : 'text-[#23251d] placeholder:text-[#59594e]'
                )}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  style={{ transform: 'none' }}
                  aria-label="Clear search"
                  className={cn('p-1 rounded-full', isDark ? 'text-zinc-500 hover:text-zinc-200' : 'text-[#59594e] hover:text-[#23251d]')}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className={cn('py-5 text-center text-xs uppercase', isDark ? 'text-zinc-500' : 'text-[#59594e]')}>
                No matches found
              </p>
            ) : (
              filteredOptions.map((option, idx) => {
                const isSelected = value === option.value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    style={{ transform: 'none' }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm text-left transition-colors',
                      isDark
                        ? isSelected
                          ? 'bg-[#d7ef00] text-[#23251d] font-bold'
                          : isHighlighted
                            ? 'bg-white/10 text-white'
                            : 'text-zinc-300'
                        : isSelected
                          ? 'bg-[#20211f] text-[#d9ed00] font-bold'
                          : isHighlighted
                            ? 'bg-[#f5f0e6] text-[#23251d]'
                            : 'text-[#23251d]/85'
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
