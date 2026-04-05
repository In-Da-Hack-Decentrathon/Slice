"use client";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@/components/ui/input-otp";

interface TotpCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
}

export function TotpCodeInput({
  value,
  onChange,
  onComplete,
  disabled,
}: TotpCodeInputProps) {
  function handleChange(newValue: string) {
    onChange(newValue);
    if (newValue.length === 6 && onComplete) {
      onComplete(newValue);
    }
  }

  return (
    <InputOTP
      maxLength={6}
      value={value}
      onChange={handleChange}
      disabled={disabled}
    >
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={3} />
        <InputOTPSlot index={4} />
        <InputOTPSlot index={5} />
      </InputOTPGroup>
    </InputOTP>
  );
}
