import { useState, useEffect } from "react";
import type { Document } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, FileText, Loader2 } from "lucide-react";

interface DocumentViewerModalProps {
  document: Document | null;
  isOpen: boolean;
  onClose: () => void;
  userRole: string;
}

export function DocumentViewerModal({ document, isOpen, onClose, userRole }: DocumentViewerModalProps) {
  const [documentUrl, setDocumentUrl] = useState<string>("");
  const [htmlContent, setHtmlContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && document) {
      setIsLoading(true);
      
      if (userRole === "creator") {
        // For creators, fetch both HTML for preview and file blob for download
        Promise.all([
          fetch(`/api/documents/${document.id}/html`).then(r => r.ok ? r.text() : Promise.reject('Failed to load HTML')),
          fetch(`/api/documents/${document.id}/file`).then(r => r.ok ? r.blob() : Promise.reject('Failed to load file'))
        ])
          .then(([html, blob]) => {
            setHtmlContent(html);
            const url = URL.createObjectURL(blob);
            setDocumentUrl(url);
            setIsLoading(false);
          })
          .catch((error) => {
            console.error("Error loading document:", error);
            setIsLoading(false);
          });
      } else {
        // For issuers, load as blob URL for Office viewer
        fetch(`/api/documents/${document.id}/file`)
          .then((response) => {
            if (response.ok) {
              return response.blob();
            }
            throw new Error("Failed to load document");
          })
          .then((blob) => {
            const url = URL.createObjectURL(blob);
            setDocumentUrl(url);
            setIsLoading(false);
          })
          .catch((error) => {
            console.error("Error loading document:", error);
            setIsLoading(false);
          });
      }
    }

    return () => {
      if (documentUrl) {
        URL.revokeObjectURL(documentUrl);
      }
    };
  }, [isOpen, document, userRole]);

  if (!document) return null;

  const handleDownload = () => {
    if (documentUrl && document) {
      const link = window.document.createElement('a');
      link.href = documentUrl;
      link.download = `${document.docName}.docx`;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
    }
  };

  const handleDownloadPDF = async () => {
    if (document) {
      try {
        const response = await fetch(`/api/documents/${document.id}/pdf`);
        if (!response.ok) throw new Error('PDF conversion failed');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = window.document.createElement('a');
        link.href = url;
        link.download = `${document.docName}.pdf`;
        window.document.body.appendChild(link);
        link.click();
        window.URL.revokeObjectURL(url);
        window.document.body.removeChild(link);
      } catch (error) {
        console.error('Error downloading PDF:', error);
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl flex items-center gap-2">
                <FileText className="w-6 h-6 text-primary" />
                {document.docName}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Doc Number: {document.docNumber} | Revision: v{document.revisionNumber}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleDownload} data-testid="button-download-doc">
                <Download className="w-4 h-4 mr-2" />
                Download DOCX
              </Button>
              <Button variant="outline" onClick={handleDownloadPDF} data-testid="button-download-pdf">
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-[600px]">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : userRole === "creator" ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-blue-900 dark:text-blue-100">
                  <strong>Note:</strong> Viewing document in read-only PDF-like format
                </p>
              </div>
              <div className="border-2 border-border rounded-lg overflow-auto bg-white dark:bg-gray-900 p-8 h-[600px]">
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: htmlContent }}
                />
              </div>
              <p className="text-xs text-center text-muted-foreground">
                Read-only view (PDF-like format)
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                <p className="text-sm text-green-900 dark:text-green-100">
                  <strong>Note:</strong> Viewing original .docx document
                </p>
              </div>
              <div className="border-2 border-border rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900">
                <iframe
                  src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(window.location.origin + '/api/documents/' + document.id + '/file')}`}
                  className="w-full h-[600px]"
                  title="Document Viewer"
                />
              </div>
              <p className="text-xs text-center text-muted-foreground">
                Viewing .docx via Microsoft Office Online Viewer
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
