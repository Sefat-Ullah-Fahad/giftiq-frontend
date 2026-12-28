'use client';

import React, { memo } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = memo(function Input({ label, className = '', id, ...rest }: InputProps) {
  const inputEl = (
    <input
      id={id}
      className={`w-full min-w-0 px-3.5 py-2.5 text-[0.9375rem] sm:text-[0.9375rem] font-normal leading-normal bg-white border border-[#E7DDD5] rounded-xl focus:border-[#B86B77] transition-colors ${className}`}
      {...rest}
    />
  );
  if (!label) return inputEl;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block type-label text-[#5A514D] mb-1">
        {label}
      </label>
      {inputEl}
    </div>
  );
});

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export const Textarea = memo(function Textarea({ label, className = '', id, ...rest }: TextareaProps) {
  const el = (
    <textarea
      id={id}
      className={`w-full min-w-0 px-3.5 py-2.5 text-[0.9375rem] sm:text-[0.9375rem] font-normal leading-relaxed bg-white border border-[#E7DDD5] rounded-xl focus:border-[#B86B77] transition-colors ${className}`}
      {...rest}
    />
  );
  if (!label) return el;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block type-label text-[#5A514D] mb-1">
        {label}
      </label>
      {el}
    </div>
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select = memo(function Select({ label, className = '', id, children, ...rest }: SelectProps) {
  const el = (
    <select
      id={id}
      className={`w-full min-w-0 px-3 py-2.5 text-[0.9375rem] sm:text-[0.9375rem] font-normal leading-normal bg-[#FAF6F2] border border-[#E7DDD5] rounded-xl text-[#231F20] focus:border-[#B86B77] transition-colors ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
  if (!label) return el;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block type-label text-[#5A514D] mb-1">
        {label}
      </label>
      {el}
    </div>
  );
});
