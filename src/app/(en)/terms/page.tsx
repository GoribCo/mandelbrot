import { InfoView, infoMetadata } from "@/components/views/InfoView";

export const metadata = infoMetadata("en", "terms");

export default function Page() {
  return <InfoView lang="en" id="terms" />;
}
