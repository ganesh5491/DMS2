import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Document, ActivityLog } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FileText, MessageSquare } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface ReviewModalProps {
  document: Document;
  isOpen: boolean;
  onClose: () => void;
  role: "approver" | "issuer";
}

export function ReviewModal({ document, isOpen, onClose, role }: ReviewModalProps) {
  const { toast } = useToast();
  const [remarks, setRemarks] = useState("");
  const [shareWithDepartments, setShareWithDepartments] = useState(false);
  const [htmlContent, setHtmlContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const { data: activityLogs } = useQuery<ActivityLog[]>({
    queryKey: [`/api/documents/${document.id}/activity`],
    enabled: role === "issuer" && isOpen,
  });

  const approverRemarks = activityLogs?.find(
    (log) => log.action === "approve" || log.action === "decline"
  )?.remarks;

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetch(`/api/documents/${document.id}/html`)
        .then((response) => {
          if (response.ok) {
            return response.text();
          }
          throw new Error("Failed to load document");
        })
        .then((html) => {
          setHtmlContent(html);
          setIsLoading(false);
        })
        .catch((error) => {
          console.error("Error loading document:", error);
          setIsLoading(false);
        });
    }
  }, [isOpen, document.id]);

  const reviewMutation = useMutation({
    mutationFn: async (action: "approve" | "decline" | "issue") => {
      const endpoint = role === "approver" 
        ? `/api/documents/${document.id}/approve`
        : `/api/documents/${document.id}/issue`;
      
      await apiRequest("POST", endpoint, {
        action,
        remarks,
        shareWithDepartments: role === "approver" ? shareWithDepartments : undefined,
      });
    },
    onSuccess: (_, action) => {
      const actionText = action === "approve" ? "approved" : action === "decline" ? "declined" : "issued";
      toast({
        title: "Success",
        description: `Document ${actionText} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      onClose();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleApprove = () => {
    reviewMutation.mutate("approve");
  };

  const handleDecline = () => {
    if (!remarks.trim()) {
      toast({
        title: "Remarks Required",
        description: "Please provide remarks when declining a document",
        variant: "destructive",
      });
      return;
    }
    reviewMutation.mutate("decline");
  };

  const handleIssue = () => {
    reviewMutation.mutate("issue");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {role === "approver" ? "Review Document" : "Issue Document"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <Label className="text-xs text-muted-foreground">Document Name</Label>
              <p className="text-sm font-medium mt-1">{document.docName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Document Number</Label>
              <p className="text-sm font-medium mt-1">{document.docNumber}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Preparer</Label>
              <p className="text-sm font-medium mt-1">{document.preparerName}</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Revision</Label>
              <p className="text-sm font-medium mt-1">v{document.revisionNumber}</p>
            </div>
          </div>

          {document.reasonForRevision && (
            <div className="p-4 bg-muted/50 rounded-lg">
              <Label className="text-xs text-muted-foreground">Reason for Revision</Label>
              <p className="text-sm mt-1">{document.reasonForRevision}</p>
            </div>
          )}

          {role === "issuer" && approverRemarks && (
            <Card className="p-4 border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800">
              <div className="flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="flex-1">
                  <Label className="text-xs text-muted-foreground">Approver's Remarks</Label>
                  <p className="text-sm mt-1 text-foreground">{approverRemarks}</p>
                </div>
              </div>
            </Card>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              <Label className="text-sm font-medium">Document Preview</Label>
            </div>
            {isLoading ? (
              <div className="flex items-center justify-center h-96 border-2 border-border rounded-lg bg-gray-50 dark:bg-gray-900">
                <div className="text-muted-foreground">Loading document preview...</div>
              </div>
            ) : (
              <div className="border-2 border-border rounded-lg overflow-auto bg-white dark:bg-gray-900 p-6 h-96">
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: htmlContent }}
                />
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Read-only document preview
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="remarks" className="text-sm font-medium">
              Your Remarks {role === "approver" && <span className="text-destructive">(Required for declining)</span>}
            </Label>
            <Textarea
              id="remarks"
              placeholder="Add your remarks here..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="min-h-24 resize-none"
              data-testid="textarea-remarks"
            />
          </div>

          {role === "approver" && (
            <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
              <Checkbox
                id="share"
                checked={shareWithDepartments}
                onCheckedChange={(checked) => setShareWithDepartments(checked === true)}
                data-testid="checkbox-share-departments"
              />
              <Label htmlFor="share" className="text-sm cursor-pointer font-medium">
                Share with departments
              </Label>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {role === "approver" ? (
            <>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={reviewMutation.isPending}
                data-testid="button-modal-cancel"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDecline}
                disabled={reviewMutation.isPending}
                data-testid="button-decline"
              >
                Decline
              </Button>
              <Button
                onClick={handleApprove}
                disabled={reviewMutation.isPending}
                data-testid="button-approve"
              >
                {reviewMutation.isPending ? "Processing..." : "Approve"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={reviewMutation.isPending}
                data-testid="button-modal-cancel"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDecline}
                disabled={reviewMutation.isPending}
                data-testid="button-decline-issuer"
              >
                Decline
              </Button>
              <Button
                onClick={handleIssue}
                disabled={reviewMutation.isPending}
                data-testid="button-issue-confirm"
              >
                {reviewMutation.isPending ? "Issuing..." : "Issue Document"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
