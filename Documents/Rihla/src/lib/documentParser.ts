// Rihla — Client-side document parser for child-safe AI Q&A
// Safely extracts text from PDFs and text files on the client side to avoid
// Deno Edge Function memory limits and timeouts.

export async function extractDocumentText(file: File): Promise<string> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isText =
    file.type.startsWith("text/") ||
    /\.(txt|md|csv|json)$/i.test(file.name);
  const isImage =
    file.type.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name);

  if (isPdf) {
    try {
      const pdfjs = await import("pdfjs-dist");

      // Setup worker source (using bundled worker or unpkg fallback)
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        try {
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.mjs",
            import.meta.url
          ).toString();
        } catch {
          pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        }
      }

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(arrayBuffer),
        useSystemFonts: true,
      });

      const pdf = await loadingTask.promise;
      let fullText = "";

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) => item.str ?? "")
          .filter(Boolean)
          .join(" ");

        if (pageText.trim()) {
          fullText += `[صفحة ${pageNum} / Page ${pageNum}]\n${pageText.trim()}\n\n`;
        }

        // Cap text at 20,000 characters to keep inside LLM context window
        if (fullText.length > 20000) {
          fullText = fullText.slice(0, 20000) + "\n...[تم اختصار باقي المستند لتفادي الإطالة]";
          break;
        }
      }

      return fullText.trim() || `[مستند PDF فارغ أو يتكون من صور فقط: ${file.name}]`;
    } catch (err) {
      console.error("PDF extraction error:", err);
      return `[تعذر استخراج النص الكامل من ملف PDF: ${file.name}. سيتم توجيه الطفل بناءً على اسم الملف]`;
    }
  }

  if (isText) {
    try {
      const text = await file.text();
      return text.slice(0, 20000).trim();
    } catch (err) {
      console.error("Text file read error:", err);
      return `[ملف نصي مرفق: ${file.name}]`;
    }
  }

  if (isImage) {
    return `[ملف صورة مرفق: ${file.name} (نوع الملف: ${file.type || "صورة"}، الحجم: ${Math.round(file.size / 1024)} كيلوبايت). ساعد الطفل في فهم ومناقشة محتوى الصورة]`;
  }

  return `[ملف مرفق: ${file.name}]`;
}
