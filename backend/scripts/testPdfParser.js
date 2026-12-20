import extractPdfText from "../src/utils/pdfParser.js";

const filePath = "./uploads/1789074813153-sample-local-pdf.pdf";

const test = async () => {
  try {
    const result = await extractPdfText(filePath);

    console.log("Pages:", result.totalPages);

    console.log("\nPage-wise text:");

    result.pages.forEach((page) => {
      console.log(`\n--- Page ${page.pageNumber} ---`);
      console.log(page.text.slice(0, 300));
    });
  } catch (error) {
    console.error("PDF extraction failed:", error);
  }
};

test();