import { HowView, howMetadata } from "@/components/views/HowView";

export const metadata = howMetadata("en");

export default function Page() {
  return <HowView lang="en" />;
}
