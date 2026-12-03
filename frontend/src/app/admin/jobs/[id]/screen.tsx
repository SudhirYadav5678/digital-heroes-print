"use client";
import { OrderDetail } from "@/pages";
import { ProtectedView } from "@/components/protected-view";
export default function Screen({ id }: { id: string }) {
  return (
    <ProtectedView>
      <OrderDetail id={id} admin />
    </ProtectedView>
  );
}
