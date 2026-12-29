import { MakeView, makeMetadata } from "@/views/MakeView";

export const metadata = makeMetadata("en");

export default function Page() {
  return <MakeView lang="en" />;
}
