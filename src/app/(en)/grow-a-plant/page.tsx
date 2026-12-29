import { MakerView, makerMetadata } from "@/components/views/MakerView";

export const metadata = makerMetadata("en", "plant");

export default function Page() {
  return <MakerView lang="en" id="plant" />;
}
