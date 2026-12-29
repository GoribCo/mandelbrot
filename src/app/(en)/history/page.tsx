import { HistoryView, historyMetadata } from "@/views/HistoryView";

export const metadata = historyMetadata("en");

export default function Page() {
  return <HistoryView lang="en" />;
}
