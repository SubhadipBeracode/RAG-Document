const chunkText = (text, chunkSize = 500, overlap = 100) => {
  if (!text || !text.trim()) {
    return [];
  }

  const words = text.trim().split(/\s+/);

  const chunks = [];

  let start = 0;
  let chunkIndex = 0;

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);

    const chunk = words.slice(start, end).join(" ");

    chunks.push({
      text: chunk,
      chunkIndex,
    });

    chunkIndex++;

    start += chunkSize - overlap;
  }

  return chunks;
};

const chunkPages = (pages, chunkSize = 500, overlap = 100) => {
  const allChunks = [];
  let globalChunkIndex = 0;

  for (const page of pages) {
    const pageChunks = chunkText(page.text, chunkSize, overlap);

    for (const chunk of pageChunks) {
      allChunks.push({
        text: chunk.text,
        pageNumber: page.pageNumber,
        chunkIndex: globalChunkIndex,
      });

      globalChunkIndex++;
    }
  }

  return allChunks;
};

export { chunkText, chunkPages };