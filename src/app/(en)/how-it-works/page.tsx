import { HowView, howMetadata } from "@/views/HowView";

export const metadata = howMetadata("en");

export default function Page() {
  return <HowView lang="en" />;
}
