'use client';

import {
  Checkbox,
  Field,
  NativeSelect,
  Switch,
  Textarea,
  type TextareaProps,
} from '@chakra-ui/react';
import { forwardRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

interface FieldFrame {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
}

function Frame({ label, error, hint, required, children }: FieldFrame & { children: ReactNode }) {
  return (
    <Field.Root invalid={!!error} required={required}>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      {children}
      {hint && !error ? <Field.HelperText>{hint}</Field.HelperText> : null}
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  );
}

export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaProps & FieldFrame>(
  function TextareaField({ label, error, hint, required, ...input }, ref) {
    return (
      <Frame label={label} error={error} hint={hint} required={required}>
        <Textarea ref={ref} autoresize {...input} />
      </Frame>
    );
  },
);

export interface Option {
  value: string;
  label: string;
}

export const SelectField = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> &
    FieldFrame & { options: readonly Option[]; placeholder?: string }
>(function SelectField({ label, error, hint, required, options, placeholder, ...select }, ref) {
  return (
    <Frame label={label} error={error} hint={hint} required={required}>
      <NativeSelect.Root>
        <NativeSelect.Field ref={ref} {...select}>
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Frame>
  );
});

/** A select without its own label (filters above a list): `label` is read by screen readers. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  /** The "no filter" choice; null when one of the options must always be chosen. */
  allLabel: string | null;
}) {
  return (
    <NativeSelect.Root size="sm" width="auto" minW="40">
      <NativeSelect.Field
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {allLabel === null ? null : <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Checkbox.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={(e) => onChange(e.checked === true)}
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control />
      <Checkbox.Label>{label}</Checkbox.Label>
    </Checkbox.Root>
  );
}

export function SwitchField({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Switch.Root checked={checked} disabled={disabled} onCheckedChange={(e) => onChange(e.checked)}>
      <Switch.HiddenInput />
      <Switch.Control />
      <Switch.Label>{label}</Switch.Label>
    </Switch.Root>
  );
}

/** A switch bound to a boolean field of a react-hook-form form. */
export function FormSwitch<T extends FieldValues, TOut>({
  control,
  name,
  label,
  disabled,
}: {
  control: Control<T, unknown, TOut>;
  name: FieldPath<T>;
  label: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <SwitchField
          label={label}
          checked={field.value === true}
          onChange={field.onChange}
          disabled={disabled}
        />
      )}
    />
  );
}
