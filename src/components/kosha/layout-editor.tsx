"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { actions, validBay, type KoshaState } from "@/lib/store";
import type { Hall } from "@/lib/types";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n) || lo));

export function LayoutEditor({ s, children }: { s: KoshaState; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Hall[]>(s.halls);

  function onOpenChange(o: boolean) {
    if (o) setDraft(s.halls);
    setOpen(o);
  }

  const patch = (id: string, p: Partial<Hall>) => setDraft((d) => d.map((h) => (h.id === id ? { ...h, ...p } : h)));
  const displaced = s.devices.filter((d) => d.bay && validBay(s.halls, d.bay) && !validBay(draft, d.bay));

  function save() {
    const halls = draft.map((h) => ({ ...h, name: h.name.trim() || "Untitled hall" }));
    actions.setHalls(halls);
    setOpen(false);
    toast.success("Layout saved", {
      description: displaced.length ? `${displaced.length} container moved to Unassigned.` : `${halls.length} ${halls.length === 1 ? "hall" : "halls"}, ${halls.reduce((a, h) => a + h.rows * h.cols, 0)} bays.`,
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Warehouse layout</SheetTitle>
          <SheetDescription>Match halls and bays to your floor. Each bay holds one 5 × 5 ft container.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
          {draft.map((h, i) => (
            <div key={h.id} className="rounded-xl border p-4">
              <div className="flex items-end gap-2">
                <div className="grid flex-1 gap-1.5">
                  <Label htmlFor={`hall-${h.id}`}>Hall {i + 1} name</Label>
                  <Input id={`hall-${h.id}`} value={h.name} onChange={(e) => patch(h.id, { name: e.target.value })} />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${h.name}`}
                  disabled={draft.length === 1}
                  onClick={() => setDraft((d) => d.filter((x) => x.id !== h.id))}
                >
                  <Trash2 className="text-muted-foreground" />
                </Button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor={`rows-${h.id}`}>Rows</Label>
                  <Input
                    id={`rows-${h.id}`}
                    type="number"
                    min={1}
                    max={8}
                    value={h.rows}
                    onChange={(e) => patch(h.id, { rows: clamp(Number(e.target.value), 1, 8) })}
                    className="tabular"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor={`cols-${h.id}`}>Bays per row</Label>
                  <Input
                    id={`cols-${h.id}`}
                    type="number"
                    min={1}
                    max={10}
                    value={h.cols}
                    onChange={(e) => patch(h.id, { cols: clamp(Number(e.target.value), 1, 10) })}
                    className="tabular"
                  />
                </div>
              </div>
              <p className="mt-2 text-[12px] text-muted-foreground tabular">
                {h.rows * h.cols} bays · about {((h.rows * h.cols * 2.75) | 0).toLocaleString("en-IN")} t capacity
              </p>
            </div>
          ))}
          <Button
            variant="outline"
            className="w-full border-dashed"
            onClick={() => setDraft((d) => [...d, { id: `h${Date.now().toString(36)}`, name: `Hall ${d.length + 1}`, rows: 2, cols: 4 }])}
          >
            <Plus />
            Add hall
          </Button>
          {displaced.length > 0 && (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-[12.5px] text-warning">
              {displaced.map((d) => d.container.name).join(", ")} will move to Unassigned because {displaced.length === 1 ? "its bay" : "their bays"} no longer
              exist.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={save}>Save layout</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
