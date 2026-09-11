import fs from "fs/promises";

import { PDFParse } from "pdf-parse";
import { createCanvas } from "@napi-rs/canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { createWorker } from "tesseract.js";

const extractPdfText = async (filePath) => {
  const data = await fs.readFile(filePath);

  /*
   * ----------------------------------------
   * 1. Try normal PDF text extraction first
   * ----------------------------------------
   */

  const parser = new PDFParse({
    data,
  });

  const result = await parser.getText();

  await parser.destroy();

  const pages = result.text
    .split(/--\s*\d+\s+of\s+\d+\s*--/)
    .map((text) => text.trim())
    .filter((text) => text.length > 0)
    .map((text, index) => ({
      pageNumber: index + 1,
      text,
    }));

  /*
   * If normal text extraction worked,
   * return the existing result.
   */

  if (result.text && result.text.trim().length > 20) {
    return {
      text: result.text,
      totalPages: result.total,
      pages,
      ocrUsed: false,
    };
  }

  /*
   * ----------------------------------------
   * 2. No usable text → OCR fallback
   * ----------------------------------------
   */

  console.log(
    "No usable text found. Starting OCR..."
  );

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(data),
    disableWorker: true,
  });

  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;

  const worker = await createWorker("eng");

  const ocrPages = [];

  try {
    for (
      let pageNumber = 1;
      pageNumber <= totalPages;
      pageNumber++
    ) {
      console.log(
        `OCR processing page ${pageNumber}/${totalPages}...`
      );

      const page =
        await pdf.getPage(pageNumber);

      /*
       * Higher scale = better OCR accuracy
       * but uses more memory.
       */
      const scale = 2;

      const viewport =
        page.getViewport({
          scale,
        });

      const canvas = createCanvas(
        Math.ceil(viewport.width),
        Math.ceil(viewport.height)
      );

      const context =
        canvas.getContext("2d");

      try {
        await page.render({
          canvasContext: context,
          viewport,
        }).promise;
      } catch (error) {
        console.error("PDF page render failed:", error);
        throw error;
      }

      /*
       * Convert rendered PDF page
       * into PNG buffer.
       */
      const imageBuffer =
        canvas.toBuffer("image/png");

      let ocrResult;

      try {
        const result = await worker.recognize(imageBuffer);
        ocrResult = result.data;
      } catch (error) {
        console.error("Tesseract OCR failed:", error);
        throw error;
      }

      const text =
        ocrResult.text?.trim() || "";

      if (text.length > 0) {
        ocrPages.push({
          pageNumber,
          text,
        });
      }

      page.cleanup();
    }
  } finally {
    await worker.terminate();
  }

  const ocrText = ocrPages
    .map((page) => page.text)
    .join("\n\n");

  console.log(
    `OCR completed. Extracted text from ${ocrPages.length}/${totalPages} pages.`
  );

  return {
    text: ocrText,
    totalPages,
    pages: ocrPages,
    ocrUsed: true,
  };
};

export default extractPdfText;