import { InfoView, infoMetadata } from "@/views/InfoView";

export const metadata = infoMetadata("en", "faq");

export default function Page() {
  return <InfoView lang="en" id="faq" />;
}
