import { MakerView, makerMetadata } from "@/views/MakerView";

export const metadata = makerMetadata("en", "snowflake");

export default function Page() {
  return <MakerView lang="en" id="snowflake" />;
}
