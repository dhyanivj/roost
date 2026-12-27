import { Suspense } from "react";
import RoostCatalogApp from "@/components/RoostCatalogApp";

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <RoostCatalogApp />
    </Suspense>
  );
}
