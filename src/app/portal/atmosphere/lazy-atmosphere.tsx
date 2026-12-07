import { lazy, Suspense } from "react";

import { useMotionPreference } from "@/shared/lib/motion-preference";

import type { AtmosphereScene } from "./constellation-budget";

// The decorative layer's code loads only when motion is on (MR2-07, MR2-08).
const Atmosphere = lazy(() =>
  import("./atmosphere").then((module) => ({ default: module.Atmosphere })),
);

/** The atmosphere for a scene, rendered and loaded only while motion is on. */
export function LazyAtmosphere({ scene }: { scene?: AtmosphereScene }) {
  const { motion } = useMotionPreference();
  if (!motion) return null;
  return (
    <Suspense fallback={null}>
      <Atmosphere scene={scene} />
    </Suspense>
  );
}
