"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBaseUrl } from "@/lib/get-base-url";

export function CreateEventDialog() {
  const [open, setOpen] = useState(false);

  async function createEvent(formData: FormData) {
    const baseUrl = getBaseUrl();

    const res = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        date: formData.get("date"),
        location: formData.get("location"),
        status: "upcoming",
      }),
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      console.error("Error creating event");
      return;
    }

    setOpen(false);
    window.location.reload();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Create Event</Button>
      </DialogTrigger>

      <DialogContent>
        <form action={createEvent} className="space-y-4">
          <Input name="title" placeholder="Event title" required />
          <Input name="date" type="date" required />
          <Input name="location" placeholder="Location" required />

          <Button type="submit">Create</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}