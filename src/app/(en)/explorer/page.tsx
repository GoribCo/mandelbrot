import { ExplorerView, explorerMetadata } from "@/components/views/ExplorerView";

export const metadata = explorerMetadata("en");

export default function Page() {
  return <ExplorerView lang="en" />;
}
