import { useQuery } from "@tanstack/react-query";
import type { Document } from "@shared/schema";
import { StatCard } from "@/components/stat-card";
import { FileInput, CheckCircle, FileText, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { ReviewModal } from "@/components/review-modal";

export default function IssuerDashboard() {
  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents/all"],
  });

  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const stats = {
    pendingIssuance: documents.filter((d) => d.status === "approved").length,
    issued: documents.filter((d) => d.status === "issued").length,
    total: documents.length,
    pending: documents.filter((d) => d.status === "pending").length,
  };

  const handleIssue = (document: Document) => {
    setSelectedDocument(document);
    setIsReviewModalOpen(true);
  };

  const approvedDocuments = documents.filter((d) => d.status === "approved");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-foreground">Issuer Dashboard</h1>
        <p className="text-muted-foreground mt-1">Finalize and issue approved documents</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Pending Issuance"
          value={stats.pendingIssuance}
          icon={Clock}
          description="Ready to be issued"
        />
        <StatCard
          title="Issued"
          value={stats.issued}
          icon={CheckCircle}
          description="Successfully issued"
        />
        <StatCard
          title="Total Documents"
          value={stats.total}
          icon={FileText}
          description="All documents in system"
        />
        <StatCard
          title="In Review"
          value={stats.pending}
          icon={FileInput}
          description="Awaiting approval"
        />
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold text-card-foreground mb-6">Approved Documents - Ready for Issuance</h2>
        
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading documents...
          </div>
        ) : approvedDocuments.length === 0 ? (
          <div className="text-center py-12">
            <FileInput className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No approved documents ready for issuance</p>
          </div>
        ) : (
          <div className="border border-card-border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Document Name</TableHead>
                  <TableHead>Doc Number</TableHead>
                  <TableHead>Preparer</TableHead>
                  <TableHead>Revision</TableHead>
                  <TableHead>Approved</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvedDocuments.map((doc) => (
                  <TableRow key={doc.id} data-testid={`row-approved-${doc.id}`}>
                    <TableCell className="font-medium">{doc.docName}</TableCell>
                    <TableCell>{doc.docNumber}</TableCell>
                    <TableCell>{doc.preparerName}</TableCell>
                    <TableCell>v{doc.revisionNumber}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {doc.updatedAt && formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleIssue(doc)}
                        data-testid={`button-issue-${doc.id}`}
                      >
                        Issue Document
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {selectedDocument && (
        <ReviewModal
          document={selectedDocument}
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setSelectedDocument(null);
          }}
          role="issuer"
        />
      )}
    </div>
  );
}
