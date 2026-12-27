import React from "react";
import { FaWhatsapp } from "react-icons/fa";

export function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return <FaWhatsapp size={size} aria-hidden="true" style={{ flexShrink: 0 }} />;
}
