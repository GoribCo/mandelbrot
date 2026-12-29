import { LearnView, learnMetadata } from "@/components/views/LearnView";

export const metadata = learnMetadata("en");

export default function Page() {
  return <LearnView lang="en" />;
}
