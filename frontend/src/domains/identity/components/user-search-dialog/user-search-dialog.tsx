"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import type { Role, User } from "@/domains/identity/entities/user";
import { Check, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface UserSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called when user selects a person. In single mode, dialog closes after. */
  onSelect: (user: User) => void;
  /** Pre-filter by role (e.g. "verifier") */
  roleFilter?: Role;
  /** Allow selecting multiple users */
  multiple?: boolean;
  /** Already selected wallet addresses (for highlighting) */
  selected?: string[];
  /** Custom dialog title */
  title?: string;
}

export function UserSearchDialog({
  open,
  onOpenChange,
  onSelect,
  roleFilter,
  multiple = false,
  selected = [],
  title,
}: UserSearchDialogProps) {
  const t = useTranslations("userSearch");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(
    async (q: string) => {
      setIsLoading(true);
      try {
        const res = await userRepository.search({
          q: q || undefined,
          role: roleFilter,
          limit: 20,
        });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    },
    [roleFilter],
  );

  // Load initial results when dialog opens
  useEffect(() => {
    if (open) {
      void search("");
      setQuery("");
    }
  }, [open, search]);

  // Debounced search on query change
  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void search(query), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, open, search]);

  function handleSelect(user: User) {
    onSelect(user);
    if (!multiple) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0">
        <DialogHeader className="px-4 pt-4">
          <DialogTitle>{title ?? t("title")}</DialogTitle>
        </DialogHeader>
        <Command shouldFilter={false} className="rounded-t-none">
          <CommandInput
            placeholder={t("placeholder")}
            value={query}
            onValueChange={setQuery}
          />
          <CommandList className="max-h-72">
            {isLoading && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}
            {!isLoading && results.length === 0 && (
              <CommandEmpty>{t("noResults")}</CommandEmpty>
            )}
            {!isLoading && results.length > 0 && (
              <CommandGroup>
                {results.map((user) => {
                  const isSelected = selected.includes(user.wallet);
                  return (
                    <CommandItem
                      key={user.wallet}
                      value={user.wallet}
                      onSelect={() => handleSelect(user)}
                      className="flex items-center gap-3 px-3 py-2.5"
                    >
                      <div
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded border",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/30",
                        )}
                      >
                        {isSelected && <Check className="size-3" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs truncate">
                            {user.wallet.slice(0, 8)}...{user.wallet.slice(-4)}
                          </span>
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {user.role}
                          </Badge>
                        </div>
                        {user.nameHash && (
                          <p className="text-[11px] text-muted-foreground truncate">
                            {user.nameHash.slice(0, 16)}...
                          </p>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
        {multiple && selected.length > 0 && (
          <div className="border-t px-4 py-3">
            <p className="mb-2 text-xs text-muted-foreground">
              {t("selected")}: {selected.length}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selected.map((wallet) => (
                <Badge key={wallet} variant="secondary" className="gap-1 font-mono text-xs">
                  {wallet.slice(0, 6)}...{wallet.slice(-4)}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
