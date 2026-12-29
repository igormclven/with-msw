import type { Metadata } from "next";

import { Playground } from "@/components/playground";

export const metadata: Metadata = {
  title: "MSW Playground",
  description: "Control latency, failures, reset state, and inspect mock requests.",
};

export default function PlaygroundPage() {
  return <Playground />;
}
