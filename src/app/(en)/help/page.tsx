import { InfoView, infoMetadata } from "@/components/views/InfoView";

export const metadata = infoMetadata("en", "help");

export default function Page() {
  return <InfoView lang="en" id="help" />;
}
