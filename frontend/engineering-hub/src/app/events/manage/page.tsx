import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventManagementClient } from "@/features/events/components/event-management-client";
export const metadata: Metadata = { title: "Event Management | Engineering Hub" };
export default function EventManagementPage() { return <><PublicHeader /><EventManagementClient /><PublicFooter /></>; }
