import { InfoView, infoMetadata } from "@/views/InfoView";

export const metadata = infoMetadata("en", "contact");

export default function Page() {
  return <InfoView lang="en" id="contact" />;
}
