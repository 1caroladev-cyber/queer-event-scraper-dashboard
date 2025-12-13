"use client";

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBaseUrl } from "@/lib/get-base-url";

export function EditEventDialog({ event, children }: any) {
  const [open, setOpen] = useState(false);

  async function updateEvent(formData: FormData) {
    const baseUrl = getBaseUrl();

    await fetch(`${baseUrl}/api/events/${event.id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: formData.get("title"),
        date: formData.get("date"),
        location: formData.get("location"),
        status: formData.get("status"),
      }),
      headers: { "Content-Type": "application/json" },
    });

    setOpen(false);
    window.location.reload();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div onClick={() => setOpen(true)}>{children}</div>
      <DialogContent>
        <form action={updateEvent} className="space-y-4">
          <Input name="title" defaultValue={event.title} required />
          <Input name="date" defaultValue={event.date} type="date" required />
          <Input
            name="location"
            defaultValue={event.location}
            required
          />
          <Input name="status" defaultValue={event.status} required />

          <Button type="submit">Update</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}