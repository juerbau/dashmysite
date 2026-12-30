
import { headers } from "next/headers";
import {notFound, redirect} from "next/navigation";

import { auth } from "@/lib/auth/auth";
import AppSidebar from "@/ui/components/AppSidebar";

import {
    SidebarProvider,
    SidebarInset,
    SidebarTrigger,
} from "@/ui/components/shadcn/sidebar";
import { TooltipProvider } from "@/ui/components/shadcn/tooltip";
import { UserRound } from "lucide-react";


export default async function DashboardLayout({ children }) {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    if (!session) {
        redirect("/login");
    }

    if (!["admin", "user"].includes(session.user.role)) {
        notFound();
    }

    return (
        <TooltipProvider>
            <SidebarProvider>
                <AppSidebar role={session.user.role}/>

                <SidebarInset>
                    <header className="flex h-16 shrink-0 items-center gap-4 border-b px-6">
                        <SidebarTrigger />

                        <span className="text-sm font-medium text-muted-foreground">
                            DashMySite
                        </span>

                        <div className="ml-auto flex min-w-0 items-center gap-2">
                            <UserRound className="size-4 shrink-0" />

                            <span
                                className="truncate text-sm font-medium"
                                title={session.user.name}
                            >
                                {session.user.name}
                            </span>
                        </div>
                    </header>

                    <div className="flex flex-1 flex-col p-6">
                        {children}
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </TooltipProvider>

);
}
