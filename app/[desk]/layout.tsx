import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isDeskSlug, requireDesk } from "@/lib/desks";
import { DESK_SLUGS } from "@/lib/types";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export function generateStaticParams() {
  return DESK_SLUGS.map((desk) => ({ desk }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ desk: string }>;
}): Promise<Metadata> {
  const { desk: slug } = await params;
  if (!isDeskSlug(slug)) return {};
  const desk = requireDesk(slug);
  return {
    title: desk.channel,
    description: `Sunday board for ${desk.name} alumni in the NFL.`,
    alternates: { canonical: desk.href },
    openGraph: {
      title: `${desk.channel} · ${SITE_NAME}`,
      description: `Sunday board for ${desk.name} alumni in the NFL.`,
    },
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
  return children;
}
