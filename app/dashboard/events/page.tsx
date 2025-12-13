import { getBaseUrl } from "@/lib/get-base-url";
import { DataTable } from "./_components/data-table";
import { columns } from "./columns";
import { CreateEventDialog } from "./_components/events/create-event-dialog";

export default async function EventsPage() {
  const baseUrl = getBaseUrl();

  const res = await fetch(`${baseUrl}/api/events`, {
    cache: "no-store",
  });

  const events = await res.json();

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Events</h1>
        <CreateEventDialog />
      </div>

      <DataTable columns={columns} data={events} />
    </div>
  );
}
