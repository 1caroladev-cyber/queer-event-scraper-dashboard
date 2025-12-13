"use client";

import { EventItem } from "@/types/event";
import { getBaseUrl } from "@/lib/get-base-url";
import { Button } from "@/components/ui/button";
import { EditEventDialog } from "./edit-event-dialog";

export function EventRowActions({ event }: { event: EventItem }) {
  async function deleteEvent() {
    if (!confirm("Delete this event?")) return;

    const baseUrl = getBaseUrl();
    await fetch(`${baseUrl}/api/events/${event.id}`, {
      method: "DELETE",
    });

    window.location.reload();
  }

  return (
    <div className="flex gap-2">
      <EditEventDialog event={event}>
        <Button variant="outline" size="sm">Edit</Button>
      </EditEventDialog>

      <Button variant="destructive" size="sm" onClick={deleteEvent}>
        Delete
      </Button>
    </div>
  );
}