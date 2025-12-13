"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EventRowActions } from "./_components/events/event-row-actions";


export type Event = {
  id: string;
  title: string;
  date: string;
  location: string;
  status: string;
};

export const columns: ColumnDef<Event>[] = [
  {
    accessorKey: "title",
    header: "Title",
    id: "title",
  },
  {
    accessorKey: "date",
    header: "Date",
    id: "date",
    cell: ({ row }) => {
      const date = new Date(row.getValue("date"));
      return <span>{date.toLocaleDateString()}</span>;
    },
  },
  {
    accessorKey: "location",
    header: "Location",
    id: "location",
  },
  {
    accessorKey: "status",
    header: "Status",
    id: "status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;

      return (
        <Badge variant={status === "published" ? "default" : "secondary"}>
          {status}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => {
      const event = row.original;

      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() => console.log("edit", event.id)}
        >
          Edit
        </Button>
      );
    },
  },

  {
  id: "actions",
  header: "Actions",
  cell: ({ row }) => {
    const event = row.original;

    return (
      <EventRowActions event={event} />
    );
  },
} 
];