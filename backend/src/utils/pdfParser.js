import fs from "fs/promises";

import { PDFParse } from "pdf-parse";
import { createCanvas } from "@napi-rs/canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { createWorker } from "tesseract.js";
import logger from "./logger.js";

// A page with less text than this is treated as scanned/image-based
// and sent to OCR, even if other pages in the PDF have real text.
const MIN_USABLE_PAGE_CHARS = 20;

const ocrPageNumbers = async (data, pageNumbers) => {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    disableWorker: true,
  });

  const pdf = await loadingTask.promise;
  const worker = await createWorker("eng");

  const ocrResults = new Map();

  try {
    for (const pageNumber of pageNumbers) {
      logger.info(`OCR processing page ${pageNumber}/${pdf.numPages}...`);

      const page = await pdf.getPage(pageNumber);

      // Higher scale = better OCR accuracy but uses more memory.
      const scale = 2;
      const viewport = page.getViewport({ scale });

      const canvas = createCanvas(
        Math.ceil(viewport.width),
        Math.ceil(viewport.height)
      );

      const context = canvas.getContext("2d");

      try {
        await page.render({
          canvasContext: context,
          viewport,
        }).promise;
      } catch (error) {
        logger.error("PDF page render failed:", error);
        throw error;
      }

      const imageBuffer = canvas.toBuffer("image/png");

      try {
        const result = await worker.recognize(imageBuffer);
        ocrResults.set(
          pageNumber,
          result.data.text?.trim() || ""
        );
      } catch (error) {
        logger.error("Tesseract OCR failed:", error);
        throw error;
      }

      page.cleanup();
    }
  } finally {
    await worker.terminate();
  }

  return ocrResults;
};

const extractPdfText = async (filePath) => {
  const data = await fs.readFile(filePath);

  /*
   * ----------------------------------------
   * 1. Try normal PDF text extraction first
   * ----------------------------------------
   */
  const parser = new PDFParse({ data });

  let result;
  try {
    result = await parser.getText();
  } finally {
    await parser.destroy();
  }

  // Keep every page (even empty ones) so page numbers stay aligned
  // with the real PDF pages for a possible per-page OCR fallback.
  const extractedPages = result.text
    .split(/--\s*\d+\s+of\s+\d+\s*--/)
    .map((text, index) => ({
      pageNumber: index + 1,
      text: text.trim(),
    }));

  const totalPages = result.total || extractedPages.length;

  // pdf-parse may return no page markers at all for a fully scanned
  // PDF. Add empty stubs for the missing pages so every real page
  // is considered for OCR.
  for (let n = extractedPages.length + 1; n <= totalPages; n++) {
    extractedPages.push({ pageNumber: n, text: "" });
  }

  const pagesNeedingOcr = extractedPages
    .filter(
      (page) => page.text.length < MIN_USABLE_PAGE_CHARS
    )
    .map((page) => page.pageNumber)
    .filter((pageNumber) => pageNumber <= totalPages);

  if (!pagesNeedingOcr.length) {
    return {
      text: result.text,
      totalPages,
      pages: extractedPages.filter((page) => page.text.length > 0),
      ocrUsed: false,
    };
  }

  /*
   * ----------------------------------------
   * 2. OCR only the pages without usable text
   *    (a fully scanned PDF simply OCRs every page)
   * ----------------------------------------
   */
  logger.info(
    `No usable text on ${pagesNeedingOcr.length}/${totalPages} page(s). Starting OCR...`
  );

  const ocrResults = await ocrPageNumbers(data, pagesNeedingOcr);

  const pages = extractedPages
    .map((page) => {
      const ocrText = ocrResults.get(page.pageNumber);
      const text =
        ocrText !== undefined && ocrText.length > 0
          ? ocrText
          : page.text;
      return { pageNumber: page.pageNumber, text };
    })
    .filter((page) => page.text.length > 0);

  const ocrText = pages.map((page) => page.text).join("\n\n");

  logger.info(
    `OCR completed. Extracted text from ${ocrResults.size}/${totalPages} pages.`
  );

  return {
    text: ocrText,
    totalPages,
    pages,
    ocrUsed: true,
  };
};

export default extractPdfText;
