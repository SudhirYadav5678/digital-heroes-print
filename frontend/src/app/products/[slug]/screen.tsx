"use client";
import { Product } from "@/pages";

export default function Screen({ slug }: { slug: string }) {
  return <Product slug={slug} />;
}
