import { Button } from "./ui/button";
import { Plus } from "lucide-react";
import { captitalizeFirst } from "@/hooks/capitalize-first-word";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogHeader,
} from "./ui/dialog";
import { PotsUploadForm } from "@/app/(app)/pots/pots-forms";
import { BudgetsUploadForm } from "@/app/(app)/budgets/budgets-forms";

interface PageHeaderProps {
  pageName: string;
  containsForm: boolean;
  uploadFormType?: "budget" | "pot";
  /** Shown on the right when the page has no "Add New" button. */
  action?: React.ReactNode;
}

export function PageHeader({
  pageName,
  containsForm,
  uploadFormType,
  action,
}: PageHeaderProps) {
  return (
    <>
      <Dialog>
        <div className="py-8 flex justify-between items-center">
          <h1 className="text-[2rem] font-bold">{pageName}</h1>
          {containsForm && (
            <DialogTrigger asChild>
              <Button className="p-4 bg-[#201F24] text-white text-[0.875rem] flex items-center gap-1">
                <Plus />
                <span>
                  Add New {uploadFormType && captitalizeFirst(uploadFormType)}
                </span>
              </Button>
            </DialogTrigger>
          )}
          {!containsForm && action}
        </div>
        <DialogContent>
          <DialogHeader className="sr-only">
            <DialogTitle>Dialog uploading new {pageName}</DialogTitle>
            <DialogDescription>
              This Contains an upload form for uploading new {pageName}
            </DialogDescription>
          </DialogHeader>
          {uploadFormType &&
            (uploadFormType === "pot" ? (
              <PotsUploadForm />
            ) : (
              <BudgetsUploadForm />
            ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
