import { InfoView, infoMetadata } from "@/views/InfoView";

export const metadata = infoMetadata("en", "terms");

export default function Page() {
  return <InfoView lang="en" id="terms" />;
}
