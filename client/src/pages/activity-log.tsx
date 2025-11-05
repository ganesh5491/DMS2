import { useQuery } from "@tanstack/react-query";
import type { ActivityLog } from "@shared/schema";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, History } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface ActivityLogWithDetails extends ActivityLog {
  user?: {
    email?: string;
    firstName?: string;
    lastName?: string;
  };
  document?: {
    docName?: string;
    docNumber?: string;
  };
}

export default function ActivityLogPage() {
  const { toast } = useToast();
  const { data: logs = [], isLoading } = useQuery<ActivityLogWithDetails[]>({
    queryKey: ["/api/activity-logs"],
  });

  const handleExport = async () => {
    try {
      const response = await fetch("/api/activity-logs/export");
      if (!response.ok) throw new Error("Export failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `activity-log-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Success",
        description: "Activity log exported successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export activity log",
        variant: "destructive",
      });
    }
  };

  const getActionBadge = (action: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      created: { variant: "secondary", label: "Created" },
      submitted: { variant: "secondary", label: "Submitted" },
      approved: { variant: "default", label: "Approved" },
      declined: { variant: "destructive", label: "Declined" },
      issued: { variant: "default", label: "Issued" },
    };
    const config = variants[action] || { variant: "secondary" as const, label: action };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getUserName = (log: ActivityLogWithDetails) => {
    if (log.user?.firstName && log.user?.lastName) {
      return `${log.user.firstName} ${log.user.lastName}`;
    }
    return log.user?.email || "Unknown User";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">Activity Log</h1>
          <p className="text-muted-foreground mt-1">Complete document history and actions</p>
        </div>
        <Button onClick={handleExport} data-testid="button-export-log">
          <Download className="w-4 h-4 mr-2" />
          Export to Excel
        </Button>
      </div>

      <Card className="p-6">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading activity log...
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No activity recorded yet</p>
          </div>
        ) : (
          <div className="border border-card-border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Document</TableHead>
                  <TableHead>Doc Number</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Status Change</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                    <TableCell className="text-sm">
                      {log.createdAt && format(new Date(log.createdAt), "MMM d, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.document?.docName || "—"}
                    </TableCell>
                    <TableCell>{log.document?.docNumber || "—"}</TableCell>
                    <TableCell className="text-sm">
                      {getUserName(log)}
                    </TableCell>
                    <TableCell>{getActionBadge(log.action)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {log.previousStatus && log.newStatus 
                        ? `${log.previousStatus} → ${log.newStatus}`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {log.remarks || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
