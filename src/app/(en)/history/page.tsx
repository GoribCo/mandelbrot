import { HistoryView, historyMetadata } from "@/components/views/HistoryView";

export const metadata = historyMetadata("en");

export default function Page() {
  return <HistoryView lang="en" />;
}
