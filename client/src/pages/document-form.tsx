import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDocumentSchema } from "@shared/schema";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Upload, ArrowLeft } from "lucide-react";
import { useState } from "react";

const documentFormSchema = insertDocumentSchema.extend({
  file: z.instanceof(File, { message: "Please upload a document file" }),
});

type DocumentFormValues = z.infer<typeof documentFormSchema>;

export default function DocumentForm() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentFormSchema),
    defaultValues: {
      docName: "",
      docNumber: "",
      revisionNumber: 0,
      duePeriod: "",
      preparerName: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : "",
      reasonForRevision: "",
      creatorId: user?.id || "",
    },
  });

  const createDocumentMutation = useMutation({
    mutationFn: async (data: DocumentFormValues) => {
      const formData = new FormData();
      formData.append("file", data.file);
      formData.append("docName", data.docName);
      formData.append("docNumber", data.docNumber);
      formData.append("revisionNumber", data.revisionNumber.toString());
      formData.append("duePeriod", data.duePeriod || "");
      formData.append("preparerName", data.preparerName);
      formData.append("reasonForRevision", data.reasonForRevision || "");
      formData.append("creatorId", data.creatorId);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create document");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Document created successfully and submitted for approval",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setLocation("/documents");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DocumentFormValues) => {
    createDocumentMutation.mutate(data);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.docx')) {
        toast({
          title: "Invalid file type",
          description: "Please upload only .docx files",
          variant: "destructive",
        });
        e.target.value = '';
        return;
      }
      setSelectedFile(file);
      form.setValue("file", file);
      form.clearErrors("file");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/documents")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-semibold text-foreground">Create New Document</h1>
          <p className="text-muted-foreground mt-1">Fill in the document details and upload your file</p>
        </div>
      </div>

      <Card className="p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-card-foreground">Document Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="docName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Document Name *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., Quality Control SOP" 
                          {...field} 
                          data-testid="input-doc-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="docNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Document Number *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., SOP-QC-001" 
                          {...field} 
                          data-testid="input-doc-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="revisionNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Revision Number</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-revision-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="duePeriod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Period</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., 6 months, 1 year" 
                          {...field} 
                          data-testid="input-due-period"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="preparerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preparer Name *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Your full name" 
                        {...field} 
                        data-testid="input-preparer-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reasonForRevision"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason for Revision</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe the reason for this revision..." 
                        className="min-h-24"
                        {...field} 
                        data-testid="input-reason"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-card-foreground">File Upload</h3>
              
              <FormField
                control={form.control}
                name="file"
                render={() => (
                  <FormItem>
                    <FormLabel>Document File (.docx only) *</FormLabel>
                    <FormControl>
                      <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover-elevate transition-colors">
                        <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-foreground">
                            {selectedFile ? selectedFile.name : "Click to upload or drag and drop"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Only .docx files are allowed
                          </p>
                        </div>
                        <input
                          type="file"
                          accept=".docx"
                          onChange={handleFileChange}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          data-testid="input-file"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex gap-3 pt-6">
              <Button
                type="submit"
                size="default"
                disabled={createDocumentMutation.isPending}
                data-testid="button-submit"
              >
                {createDocumentMutation.isPending ? "Creating..." : "Create Document"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation("/documents")}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </Card>
    </div>
  );
}
