"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { buildGeneralWhatsappUrl } from "@/lib/whatsapp";

interface FloatingWhatsAppProps {
  whatsappNumber: string;
}

export function FloatingWhatsApp({ whatsappNumber }: FloatingWhatsAppProps) {
  const url = buildGeneralWhatsappUrl(whatsappNumber);

  return (
    <motion.a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.35 }}
      whileTap={{ scale: 0.94 }}
      aria-label="Enquire on WhatsApp"
      className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#1E8E4E] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(30,142,78,0.55)] ring-2 ring-white/80 transition hover:bg-[#197841] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="h-5 w-5 fill-white/15" />
      <span className="hidden sm:inline">WhatsApp Enquiry</span>
      <span className="sm:hidden">Enquire</span>
    </motion.a>
  );
}
