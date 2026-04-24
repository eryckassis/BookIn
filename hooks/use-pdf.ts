"use client";

import { useState, useCallback } from "react";
import type { PDFDocument } from "@/types/pdf";

export function usePDF() {
  const [documents, setDocuments] = useState<PDFDocument[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<PDFDocument | null>(
    null
  );

  const addDocuments = useCallback((files: FileList) => {
    const newDocs: PDFDocument[] = Array.from(files)
      .filter((file) => file.type === "application/pdf")
      .map((file) => ({
        id: crypto.randomUUID(),
        name: file.name.replace(".pdf", ""),
        file,
        url: URL.createObjectURL(file),
        createdAt: new Date(),
      }));

    setDocuments((prev) => [...newDocs, ...prev]);
  }, []);

  const removeDocument = useCallback((id: string) => {
    setDocuments((prev) => {
      const doc = prev.find((d) => d.id === id);
      if (doc?.url) {
        URL.revokeObjectURL(doc.url);
      }
      return prev.filter((d) => d.id !== id);
    });
  }, []);

  const openDocument = useCallback((doc: PDFDocument) => {
    setSelectedDocument(doc);
  }, []);

  const closeDocument = useCallback(() => {
    setSelectedDocument(null);
  }, []);

  return {
    documents,
    selectedDocument,
    addDocuments,
    removeDocument,
    openDocument,
    closeDocument,
  };
}
