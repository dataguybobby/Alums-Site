import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { DeskChrome } from "@/components/SiteChrome";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { DESK_SLUGS } from "@/lib/types";
import type { Metadata } from "next";
import { deskHomeTitle } from "@/lib/seo";

export function generateStaticParams() {
  return DESK_SLUGS.map((desk) => ({ desk }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string }>;
}): Promise<Metadata> {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) return {};
  const desk = requireDesk(slug);
  return {
    title: deskHomeTitle(desk),
    description: `Sunday board for ${desk.name} alumni in the NFL.`,
  };
}

export default async function DeskLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ desk: string }>;
}) {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) notFound();
  const desk = requireDesk(slug);
  return <DeskChrome desk={desk}>{children}</DeskChrome>;
}
