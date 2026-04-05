"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { assetRepository } from "@/domains/asset/repositories/asset.repository";
import { userRepository } from "@/domains/identity/repositories/user.repository";
import { UserSearchDialog } from "@/domains/identity/components/user-search-dialog";
import { useAuth } from "@/lib/auth/auth-context";
import type { User } from "@/domains/identity/entities/user";
import { Info, Plus, X, ImageIcon, Settings2, Upload, FileText } from "lucide-react";

interface CharEntry {
  key: string;
  value: string;
}

export default function AssetCreatePage() {
  const t = useTranslations();
  const tc = useTranslations("common");
  const router = useRouter();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [threshold, setThreshold] = useState("2");
  const [verifiers, setVerifiers] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  // Photos
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrl, setPhotoUrl] = useState("");

  // Characteristics
  const [chars, setChars] = useState<CharEntry[]>([]);

  // Files (photos + documents uploaded via multipart)
  const [files, setFiles] = useState<{ file: File; key: string; preview?: string }[]>([]);

  // Pre-populate verifiers from pool
  useEffect(() => {
    async function loadVerifiers() {
      try {
        const result = await userRepository.listByRole("verifier");
        if (result.data.length > 0) {
          setVerifiers(result.data.map((u) => u.wallet));
        }
      } catch {}
    }
    void loadVerifiers();
  }, []);

  const thresholdNum = Number(threshold);
  const thresholdValid = thresholdNum >= 1 && thresholdNum <= Math.max(verifiers.length, 1);

  function handleSelectVerifier(u: User) {
    if (!verifiers.includes(u.wallet)) {
      setVerifiers((prev) => [...prev, u.wallet]);
    }
  }

  function removeVerifier(wallet: string) {
    setVerifiers((prev) => prev.filter((w) => w !== wallet));
  }

  function addPhoto() {
    const url = photoUrl.trim();
    if (!url) return;
    setPhotos((prev) => [...prev, url]);
    setPhotoUrl("");
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  function addChar() {
    setChars((prev) => [...prev, { key: "", value: "" }]);
  }

  function updateChar(index: number, field: "key" | "value", val: string) {
    setChars((prev) => prev.map((c, i) => i === index ? { ...c, [field]: val } : c));
  }

  function removeChar(index: number) {
    setChars((prev) => prev.filter((_, i) => i !== index));
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files;
    if (!selected) return;
    const newFiles = Array.from(selected).map((file, i) => {
      const isImage = file.type.startsWith("image/");
      const key = isImage ? `photo_${files.length + i}` : `doc_${file.name.replace(/\.[^.]+$/, "")}_${files.length + i}`;
      return {
        file,
        key,
        preview: isImage ? URL.createObjectURL(file) : undefined,
      };
    });
    setFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  }

  function removeFile(index: number) {
    setFiles((prev) => {
      const removed = prev[index];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit() {
    if (!description || !user?.walletAddress) return;
    setIsLoading(true);
    try {
      const characteristics: Record<string, string> = {};
      for (const c of chars) {
        if (c.key.trim() && c.value.trim()) {
          characteristics[c.key.trim()] = c.value.trim();
        }
      }

      const input = {
        description,
        ownerWallet: user.walletAddress,
        verifierWallets: verifiers,
        verificationThreshold: thresholdNum,
        photos: photos.length > 0 ? photos : undefined,
        characteristics: Object.keys(characteristics).length > 0 ? characteristics : undefined,
      };

      const result = files.length > 0
        ? await assetRepository.createWithFiles(
            input,
            files.map((f) => f.file),
            files.map((f) => f.key),
          )
        : await assetRepository.create(input);

      toast.success(t("asset.create.submit"));
      router.push(`/assets/${result.asset.assetId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tc("error"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("asset.create.title")}
        description={t("asset.create.description")}
      />

      <div className="max-w-2xl space-y-4">
        {/* Description */}
        <Card>
          <CardContent className="space-y-2 pt-6">
            <Label htmlFor="description">{t("asset.create.description")}</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("asset.create.descriptionPlaceholder")}
              rows={3}
            />
          </CardContent>
        </Card>

        {/* Photos */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">{t("asset.create.photos")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((url, i) => (
                  <div key={i} className="group relative aspect-[4/3] overflow-hidden rounded-md bg-muted">
                    <img src={url} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="size-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                placeholder={t("asset.create.photoUrlPlaceholder")}
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPhoto())}
                className="flex-1 text-sm"
              />
              <Button type="button" variant="outline" size="sm" onClick={addPhoto} disabled={!photoUrl.trim()}>
                <Plus className="mr-1 size-3.5" />
                {tc("create")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* File Upload */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Upload className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">{t("asset.create.files")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-md border p-2">
                    {f.preview ? (
                      <img src={f.preview} alt="" className="size-10 shrink-0 rounded object-cover" />
                    ) : (
                      <div className="flex size-10 shrink-0 items-center justify-center rounded bg-muted">
                        <FileText className="size-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{f.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(f.file.size / 1024).toFixed(0)} KB — {f.key}
                      </p>
                    </div>
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeFile(i)}>
                      <X className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary">
              <Upload className="size-4" />
              {t("asset.create.selectFiles")}
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
            <p className="text-xs text-muted-foreground">{t("asset.create.filesHint")}</p>
          </CardContent>
        </Card>

        {/* Characteristics */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings2 className="size-4 text-muted-foreground" />
                <CardTitle className="text-base">{t("asset.create.characteristics")}</CardTitle>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addChar}>
                <Plus className="mr-1 size-3.5" />
                {tc("create")}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {chars.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("asset.create.characteristicsHint")}</p>
            ) : (
              chars.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder={t("asset.create.charKey")}
                    value={c.key}
                    onChange={(e) => updateChar(i, "key", e.target.value)}
                    className="w-36 text-sm"
                  />
                  <Input
                    placeholder={t("asset.create.charValue")}
                    value={c.value}
                    onChange={(e) => updateChar(i, "value", e.target.value)}
                    className="flex-1 text-sm"
                  />
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeChar(i)}>
                    <X className="size-3.5" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Verifiers */}
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between">
              <Label>{t("asset.create.selectVerifiers")}</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setSearchOpen(true)}>
                <Plus className="mr-1 size-3.5" />
                {t("userSearch.addVerifiers")}
              </Button>
            </div>

            {verifiers.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("asset.create.verifiersHint")}</p>
            ) : (
              <div className="space-y-2">
                {verifiers.map((wallet) => (
                  <div key={wallet} className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
                    <span className="flex-1 font-mono text-xs truncate">{wallet}</span>
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeVerifier(wallet)}>
                      <X className="size-3.5" />
                    </Button>
                  </div>
                ))}
                <p className="text-xs text-primary">
                  {verifiers.length} {t("asset.create.verifierCount")}
                </p>
              </div>
            )}

            <UserSearchDialog
              open={searchOpen}
              onOpenChange={setSearchOpen}
              onSelect={handleSelectVerifier}
              roleFilter="verifier"
              multiple
              selected={verifiers}
              title={t("userSearch.addVerifiers")}
            />
          </CardContent>
        </Card>

        {/* Threshold */}
        <Card>
          <CardContent className="space-y-2 pt-6">
            <Label htmlFor="threshold">{t("asset.create.threshold")}</Label>
            <Input
              id="threshold"
              type="number"
              min={1}
              max={verifiers.length || 5}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
            {verifiers.length > 0 && !thresholdValid && (
              <p className="text-xs text-destructive">
                {t("asset.create.thresholdError", { max: verifiers.length })}
              </p>
            )}
            <p className="text-xs text-muted-foreground">{t("asset.create.thresholdHint")}</p>
          </CardContent>
        </Card>

        {/* What happens next */}
        <div className="flex items-start gap-2 rounded-md border bg-muted/50 p-3">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{t("asset.create.nextSteps")}</p>
            <p className="mt-1">{t("asset.create.nextStepsDescription")}</p>
          </div>
        </div>

        <Button
          className="w-full"
          onClick={handleSubmit}
          disabled={isLoading || !description || (verifiers.length > 0 && !thresholdValid)}
        >
          {isLoading ? t("common.loading") : t("asset.create.submit")}
        </Button>
      </div>
    </div>
  );
}
