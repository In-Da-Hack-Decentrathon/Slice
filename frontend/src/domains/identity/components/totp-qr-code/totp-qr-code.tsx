"use client";

import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";

interface TotpQrCodeProps {
  uri: string;
}

export function TotpQrCode({ uri }: TotpQrCodeProps) {
  // Extract secret from URI for manual entry
  const secret = new URL(uri).searchParams.get("secret") ?? "";

  return (
    <div className="flex flex-col items-center gap-4">
      <Card className="p-4">
        <CardContent className="flex items-center justify-center p-0">
          <QRCodeSVG value={uri} size={200} />
        </CardContent>
      </Card>
      <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm font-mono">
        <span className="select-all">{secret}</span>
        <CopyButton text={secret} />
      </div>
      <p className="text-xs text-muted-foreground text-center max-w-xs">
        Scan the QR code with your authenticator app or enter the secret key
        manually.
      </p>
    </div>
  );
}
