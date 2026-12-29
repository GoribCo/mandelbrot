import { InfoView, infoMetadata } from "@/views/InfoView";

export const metadata = infoMetadata("en", "privacy");

export default function Page() {
  return <InfoView lang="en" id="privacy" />;
}
