"use client";

import { useId, useState, type ComponentPropsWithRef } from "react";
import Icon from "./Icon";

type PasswordInputProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  language: "th" | "en";
};

export default function PasswordInput({ language, id, ...props }: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  if (props.value === "" && visible) setVisible(false);
  const label = language === "en"
    ? (visible ? "Hide password" : "Show password")
    : (visible ? "ซ่อนรหัส" : "แสดงรหัส");
  const fieldLabel = props["aria-label"] ?? props.placeholder;

  return <span className="password-input">
    <input autoCapitalize="none" autoCorrect="off" spellCheck={false} {...props}
      aria-label={fieldLabel} id={inputId} type={visible ? "text" : "password"}/>
    <button type="button" className="password-input-toggle" disabled={props.disabled || props.value === ""}
      aria-label={fieldLabel ? `${label} (${fieldLabel})` : label}
      aria-controls={inputId} aria-pressed={visible} onClick={() => setVisible((current) => !current)}>
      <Icon name={visible ? "eye-off" : "eye"} size={20}/>
    </button>
  </span>;
}
