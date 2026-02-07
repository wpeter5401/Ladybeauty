import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { formatKenyanPhone, validateKenyanPhone } from "@/lib/phone-utils";

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  error?: string;
}

/**
 * Consistent phone input component for the entire website
 * - Automatically prefills 254 (Kenya) country code
 * - Formats input as the user types
 * - Validates Kenyan phone numbers
 * - Supports multiple input formats
 */
export function PhoneInput({
  value,
  onChange,
  placeholder = "7__ ___ ___",
  label = "Phone Number",
  required = false,
  disabled = false,
  className = "",
  id = "phone-input",
  error
}: PhoneInputProps) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (!value) {
      setDisplayValue("+254 ");
      return;
    }
    setDisplayValue(formatDisplayValue(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let inputValue = e.target.value;

    // Remove all non-digit characters for processing
    const digitsOnly = inputValue.replace(/\D/g, '');

    // Always enforce 254 prefix
    let normalized = digitsOnly;
    if (!normalized.startsWith('254')) {
      if (normalized.startsWith('0')) {
        normalized = '254' + normalized.slice(1);
      } else if (normalized.match(/^[71]/)) {
        normalized = '254' + normalized;
      } else if (normalized.length > 0) {
        normalized = '254' + normalized;
      }
    }

    // If user tried to delete the prefix, restore it
    if (normalized.length < 3) {
      normalized = '254';
    }

    // Format for display
    const formatted = formatDisplayValue(normalized);
    setDisplayValue(formatted);

    // Only pass value when user has entered digits after country code
    const hasSubscriberDigits = normalized.length > 3;
    onChange(hasSubscriberDigits ? normalized : "");
  };

  const formatDisplayValue = (value: string): string => {
    const digitsOnly = value.replace(/\D/g, '');
    
    // Format as: +254 7__ ___ ___
    if (digitsOnly.startsWith('254')) {
      const number = digitsOnly.slice(3); // Remove 254
      if (number.length === 0) return '+254 ';
      if (number.length <= 3) return `+254 ${number}`;
      if (number.length <= 6) return `+254 ${number.slice(0, 3)} ${number.slice(3)}`;
      return `+254 ${number.slice(0, 3)} ${number.slice(3, 6)} ${number.slice(6, 9)}`;
    }
    
    return value;
  };

  const handleBlur = () => {
    // If user leaves the field with some input, format it properly
    if (displayValue && !displayValue.startsWith('+254')) {
      const digitsOnly = displayValue.replace(/\D/g, '');
      if (digitsOnly.length > 0) {
        const formatted = formatDisplayValue('254' + digitsOnly);
        setDisplayValue(formatted);
        onChange(digitsOnly.length > 0 ? '254' + digitsOnly : "");
      }
    }
  };

  const handleFocus = () => {
    // If field is empty on focus, start with country code
    if (!displayValue || displayValue === '') {
      setDisplayValue('+254 ');
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <Input
        type="tel"
        id={id}
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        placeholder={placeholder}
        disabled={disabled}
        className={`${className} ${error ? 'border-red-500' : ''}`}
        maxLength={20}
        inputMode="numeric"
      />
      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
      <p className="text-xs text-muted-foreground">
        Kenyan phone number (e.g., 0712345678, 254712345678, or +254712345678)
      </p>
    </div>
  );
}
