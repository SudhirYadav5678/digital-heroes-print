"use client";
import dynamic from "next/dynamic";
import { Loading } from "@/core";
const Editor = dynamic(() => import("@/studio").then((m) => m.Studio), {
  ssr: false,
  loading: () => <Loading text="Preparing your artwork studio…" />,
});
export default function StudioScreen({ slug }: { slug: string }) {
  return <Editor slug={slug} />;
}
