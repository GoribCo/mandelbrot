import { renderBand, type DeepRequest } from "../lib/deep";
import type { RenderRequest } from "../fractals/render";

export interface WorkerJob extends RenderRequest {
  /** For a place too deep for ordinary numbers. */
  exact?: DeepRequest;
  jobId: number;
}

export interface WorkerResult {
  jobId: number;
  rowStart: number;
  values: Float32Array<ArrayBuffer>;
  roots: Uint8Array<ArrayBuffer>;
}

// The project is typed for pages, so describe the two worker features used here.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerJob>) => void) | null;
  postMessage(message: WorkerResult, transfer: Transferable[]): void;
};

scope.onmessage = ({ data }) => {
  const { values, roots } = renderBand(data);
  scope.postMessage(
    { jobId: data.jobId, rowStart: data.rowStart, values, roots },
    [values.buffer, roots.buffer],
  );
};
