import { ReactNode } from "react"
import Link from "next/link"
import { Menu } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export default function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const navItems = [
    { name: "Events", href: "/dashboard/events" },
    { name: "Sync to Webflow", href: "/dashboard/sync" },
    { name: "Settings", href: "/dashboard/settings" },
  ]

  return (
    <div className="min-h-screen flex bg-neutral-50">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-white">
        <div className="p-6 text-xl font-semibold">🎛 Dashboard</div>
        <nav className="flex flex-col gap-1 px-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-neutral-700 hover:bg-neutral-100 hover:text-black transition"
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 w-full border-b bg-white h-14 flex items-center px-4 z-50">
        <Sheet>
          <SheetTrigger>
            <Menu className="h-6 w-6" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <div className="p-6 text-xl font-semibold border-b">
              🎛 Dashboard
            </div>
            <nav className="flex flex-col gap-1 px-4 mt-4">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-neutral-700 hover:bg-neutral-100 hover:text-black transition"
                >
                  {item.name}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
        <div className="text-lg font-medium ml-4">Dashboard</div>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-6 md:ml-0 mt-14 md:mt-0">
        {children}
      </main>
    </div>
  )
}