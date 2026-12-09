import type { Db } from "./db";
import { createPresentation, newPresentationId } from "./db/presentations";

export function createTestPresentation(db: Db, { pageCount = 3 } = {}) {
  return createPresentation(db, { id: newPresentationId(), pdfFilename: "slides.pdf", pageCount });
}
