import { ExplorerView, explorerMetadata } from "@/views/ExplorerView";

export const metadata = explorerMetadata("en");

export default function Page() {
  return <ExplorerView lang="en" />;
}
