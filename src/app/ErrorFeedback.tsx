"use client";

import { useEffect } from "react";
import { useToast } from "./ToastProvider";

export default function ErrorFeedback({ message }: { message: unknown }) {
  const notify = useToast();
  useEffect(() => { if (message) notify(message, "error"); }, [message, notify]);
  return null;
}
