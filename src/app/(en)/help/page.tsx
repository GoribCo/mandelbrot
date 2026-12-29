import { InfoView, infoMetadata } from "@/views/InfoView";

export const metadata = infoMetadata("en", "help");

export default function Page() {
  return <InfoView lang="en" id="help" />;
}
