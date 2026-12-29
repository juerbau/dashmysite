"use client";

import Link from "next/link";
import { BarChart3, Globe, Settings, Users } from "lucide-react";
import LogoutButton from "@/ui/components/LogoutButton";
import DashMySiteLogo from "@/ui/components/DashMySiteLogo";

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarFooter,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/ui/components/shadcn/sidebar";

const adminNavigation = [
    {
        title: "Websites",
        url: "/dashboard",
        icon: Globe,
    },
    {
        title: "Benutzer",
        url: "/dashboard/users",
        icon: Users,
    },
    {
        title: "Einstellungen",
        url: "/dashboard/settings",
        icon: Settings,
    },
];

const userNavigation = [
    {
        title: "Dashboard",
        url: "/dashboard",
        icon: BarChart3,
    },
    {
        title: "Einstellungen",
        url: "/dashboard/settings",
        icon: Settings,
    },
];

export default function AppSidebar({ role }) {
    const navigation =
        role === "admin" ? adminNavigation :
            role === "user" ? userNavigation : [];

    return (
        <Sidebar collapsible="icon">

            <SidebarHeader className="border-b border-sidebar-border p-4">
                <div className="flex h-8 items-center overflow-hidden">
                    <DashMySiteLogo
                        className="text-lg group-data-[collapsible=icon]:hidden"
                    />

                    <DashMySiteLogo
                        compact
                        className="hidden text-xl group-data-[collapsible=icon]:block"
                    />
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Navigation</SidebarGroupLabel>

                    <SidebarGroupContent>
                        <SidebarMenu>
                            {navigation.map((item) => (
                                <SidebarMenuItem key={item.url}>
                                    <SidebarMenuButton asChild tooltip={item.title}>
                                        <Link href={item.url}>
                                            <item.icon/>
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border p-4">
                <LogoutButton/>
            </SidebarFooter>

        </Sidebar>
    );
}