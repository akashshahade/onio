"use client";

import { useState } from "react";

import { CONTACT_EMAIL } from "@/lib/site";
import { useT } from "@/lib/store";

export function ContactForm() {
  const t = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.includes("@") || !message.trim()) {
      setNote(t("Add your name, a valid email, and a short note."));
      return;
    }
    const subject = encodeURIComponent(`Onio demo · ${warehouse.trim() || name.trim()}`);
    const body = encodeURIComponent(`${name.trim()}\n${email.trim()}\n${warehouse.trim()}\n\n${message.trim()}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setNote(t("Your email app should open with the demo request."));
  }

  return (
    <form className="rounded-[28px] border border-[#e2e2dd] bg-white p-6 md:p-8" onSubmit={onSubmit}>
      <div className="grid gap-4">
        <label className="grid gap-1.5 text-[13px] font-medium">
          {t("Name")}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-2xl border border-[#e2e2dd] bg-[#f6f6f4] px-4 text-[14px] outline-none focus:border-[#141414]"
          />
        </label>
        <label className="grid gap-1.5 text-[13px] font-medium">
          {t("Work email")}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-2xl border border-[#e2e2dd] bg-[#f6f6f4] px-4 text-[14px] outline-none focus:border-[#141414]"
          />
        </label>
        <label className="grid gap-1.5 text-[13px] font-medium">
          {t("Warehouse")}
          <input
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            className="h-11 rounded-2xl border border-[#e2e2dd] bg-[#f6f6f4] px-4 text-[14px] outline-none focus:border-[#141414]"
          />
        </label>
        <label className="grid gap-1.5 text-[13px] font-medium">
          {t("What should we cover?")}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            className="rounded-2xl border border-[#e2e2dd] bg-[#f6f6f4] px-4 py-3 text-[14px] outline-none focus:border-[#141414]"
          />
        </label>
      </div>
      <button type="submit" className="mt-5 inline-flex h-12 items-center rounded-full bg-primary px-6 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
        {t("Book a demo")}
      </button>
      <p className="mt-3 text-[13px] text-[#5c5c57]">{note || t("We reply from the same address, usually within a working day.")}</p>
    </form>
  );
}
