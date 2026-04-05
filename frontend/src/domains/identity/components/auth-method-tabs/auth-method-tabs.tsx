"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Wallet } from "lucide-react";
import type { AuthMethod } from "@/domains/identity/entities/user";

interface AuthMethodTabsProps {
  value: AuthMethod;
  onValueChange: (value: AuthMethod) => void;
}

export function AuthMethodTabs({ value, onValueChange }: AuthMethodTabsProps) {
  return (
    <Tabs
      value={value}
      onValueChange={(v) => onValueChange(v as AuthMethod)}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="totp" className="gap-2">
          <Shield className="size-4" />
          TOTP
        </TabsTrigger>
        <TabsTrigger value="web3" className="gap-2">
          <Wallet className="size-4" />
          Web3
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
