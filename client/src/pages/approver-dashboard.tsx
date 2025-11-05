import { useQuery } from "@tanstack/react-query";
import type { Document } from "@shared/schema";
import { StatCard } from "@/components/stat-card";
import { FileCheck, Clock, CheckCircle, XCircle } from "lucide-react";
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

export default function ApproverDashboard() {
  const { data: documents = [], isLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents/pending-review"],
  });

  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  const stats = {
    pending: documents.filter((d) => d.status === "pending").length,
    approved: documents.filter((d) => d.status === "approved").length,
    declined: documents.filter((d) => d.status === "declined").length,
    total: documents.length,
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      pending: { variant: "secondary", label: "Pending" },
      approved: { variant: "default", label: "Approved" },
      declined: { variant: "destructive", label: "Declined" },
      issued: { variant: "default", label: "Issued" },
    };
    const config = variants[status] || { variant: "secondary" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleReview = (document: Document) => {
    setSelectedDocument(document);
    setIsReviewModalOpen(true);
  };

  const pendingDocuments = documents.filter((d) => d.status === "pending");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-foreground">Approver Dashboard</h1>
        <p className="text-muted-foreground mt-1">Review and approve pending documents</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Pending Reviews"
          value={stats.pending}
          icon={Clock}
          description="Awaiting your approval"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          icon={CheckCircle}
          description="Successfully approved"
        />
        <StatCard
          title="Declined"
          value={stats.declined}
          icon={XCircle}
          description="Returned for revision"
        />
        <StatCard
          title="Total Reviewed"
          value={stats.total}
          icon={FileCheck}
          description="All documents"
        />
      </div>

      <Card className="p-6">
        <h2 className="text-xl font-semibold text-card-foreground mb-6">Pending Approvals</h2>
        
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading documents...
          </div>
        ) : pendingDocuments.length === 0 ? (
          <div className="text-center py-12">
            <FileCheck className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No pending documents to review</p>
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
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingDocuments.map((doc) => (
                  <TableRow key={doc.id} data-testid={`row-pending-${doc.id}`}>
                    <TableCell className="font-medium">{doc.docName}</TableCell>
                    <TableCell>{doc.docNumber}</TableCell>
                    <TableCell>{doc.preparerName}</TableCell>
                    <TableCell>v{doc.revisionNumber}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {doc.createdAt && formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleReview(doc)}
                        data-testid={`button-review-${doc.id}`}
                      >
                        Review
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
          role="approver"
        />
      )}
    </div>
  );
}
