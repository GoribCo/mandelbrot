import { FractalsView, fractalsMetadata } from "@/components/views/FractalsView";

export const metadata = fractalsMetadata("en");

export default function Page() {
  return <FractalsView lang="en" />;
}
