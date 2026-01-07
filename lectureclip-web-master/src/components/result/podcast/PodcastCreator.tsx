"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, AudioWaveform, Mic, Sparkles, Play, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { usePodcastGeneration } from "@/hooks/usePodcastGeneration";

type Props = {
  apiBase: string;
  jobId: string;
  fileKey: string;
  text: string;
  lang?: string;
  file_name: string;
  existingAudioUrl?: string;
};
// There are more but at the moments only this four voices
const TTS_VOICES = [
  { value: "charon", label: "Charon - Male (Informative)", sample: "/voice-samples/charon.wav" },
  { value: "fenrir", label: "Fenrir - Male (Excitable)", sample: "/voice-samples/fenrir.wav" },
  { value: "leda", label: "Leda - Female (Youthful)", sample: "/voice-samples/leda.wav" },
  { value: "aoede", label: "Aoede - Female (Breezy)", sample: "/voice-samples/aoede.wav" },
] as const;

export default function PodcastCreator({
  apiBase,
  jobId,
  fileKey,
  text,
  lang = "en",
  file_name,
  existingAudioUrl,
}: Props) {
  const [voice, setVoice] = useState<string>(TTS_VOICES[0].value);
  const [instructions, setInstructions] = useState<string>("");
  const [openDialog, setOpenDialog] = useState(false);
  const [editedText, setEditedText] = useState<string>(text);
  const [openEditDialog, setOpenEditDialog] = useState(false);

  const { isRunning, error, audioUrl, audioReady, setAudioReady, startNarration } =
    usePodcastGeneration(apiBase);

  const sampleRef = useRef<HTMLAudioElement | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);

  useEffect(() => {
    setEditedText(text);
  }, [text]);

  function toggleSample(src: string, id: string) {
    if (!sampleRef.current) {
      sampleRef.current = new Audio();
      sampleRef.current.preload = "none";
      sampleRef.current.onended = () => setPreviewing(null);
    }
    const a = sampleRef.current;

    if (previewing === id) {
      a.pause();
      a.currentTime = 0;
      setPreviewing(null);
      return;
    }
    setPreviewing(id);
    a.src = src;
    a.currentTime = 0;
    a.play().catch(() => setPreviewing(null));
  }

  useEffect(() => {
    return () => {
      sampleRef.current?.pause();
      sampleRef.current = null;
    };
  }, []);

  const brief = (() => {
    if (!editedText) return "";
    const MAX = 420;
    const clean = editedText.replace(/\s+/g, " ").trim();
    return clean.length > MAX ? clean.slice(0, MAX) + "…" : clean;
  })();

  const handleStartNarration = async () => {
    await startNarration(jobId, fileKey, editedText, instructions, voice, file_name, lang);
  };

  const displayedAudioUrl = audioUrl || existingAudioUrl;

  // Convert S3 URLs to use /api/file proxy to avoid CORS issues
  const proxyAudioUrl = (() => {
    if (!displayedAudioUrl) return null;
    if (displayedAudioUrl.includes("s3.amazonaws.com")) {
      try {
        const urlObj = new URL(displayedAudioUrl);
        const pathKey = urlObj.pathname.replace(/^\//, "");
        return `/api/file?key=${encodeURIComponent(pathKey)}`;
      } catch {
        return displayedAudioUrl;
      }
    }
    return displayedAudioUrl;
  })();

  const selectedVoice = TTS_VOICES.find((v) => v.value === voice);

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <Dialog open={openEditDialog} onOpenChange={setOpenEditDialog}>
          <DialogTrigger asChild>
            <Button variant="secondary" size="sm">
              Edit text
            </Button>
          </DialogTrigger>
          <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col">
            <DialogHeader>
              <DialogTitle>Edit narration text</DialogTitle>
              <DialogDescription>
                Modify the text that will be sent to the voice generator.
              </DialogDescription>
            </DialogHeader>
            <div className="grid flex-1 gap-2 overflow-hidden">
              <Label htmlFor="edit-text">Text to narrate</Label>
              <Textarea
                id="edit-text"
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="max-h-[500px] min-h-[400px] flex-1 resize-none overflow-y-auto"
              />
              <p className="text-muted-foreground text-right text-xs">
                {editedText.length} characters
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpenEditDialog(false)}>
                Cancel
              </Button>
              <Button onClick={() => setOpenEditDialog(false)}>Save changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogTrigger asChild>
            <Button variant="secondary" size="sm">
              <Sparkles className="mr-2 h-4 w-4" />
              Instructions
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add instructions</DialogTitle>
              <DialogDescription>
                Describe the podcast style (tone, pace, emphasis, examples, humor, etc.).
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="inst">Instructions</Label>
              <Textarea
                id="inst"
                placeholder="e.g.: Warm and motivational tone. Emphasize definitions and examples."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="min-h-[120px]"
                maxLength={800}
              />
              <p className="text-muted-foreground text-right text-xs">{instructions.length}/800</p>
            </div>
            <DialogFooter>
              <Button onClick={() => setOpenDialog(false)}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="flex items-center gap-2">
          <Label className="text-sm">Voice</Label>

          <Select value={voice} onValueChange={(v) => setVoice(v || TTS_VOICES[0].value)}>
            <SelectTrigger className="w-auto min-w-[200px] pr-7 [&>span]:truncate">
              <SelectValue placeholder="Select a voice" />
            </SelectTrigger>
            <SelectContent>
              {TTS_VOICES.map((v) => (
                <SelectItem key={v.value} value={v.value} className="pr-1">
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="truncate">{v.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="h-9"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (selectedVoice) toggleSample(selectedVoice.sample, selectedVoice.value);
            }}
          >
            {previewing === voice ? (
              <>
                <Square className="mr-2 h-4 w-4" /> Stop sample
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" /> Play sample
              </>
            )}
          </Button>
        </div>

        <div className="ml-auto">
          <Button onClick={handleStartNarration} disabled={isRunning || !editedText}>
            <Mic className="mr-2 h-4 w-4" />
            {isRunning ? "Generating…" : "Generate podcast"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="bg-card flex flex-col rounded-xl border p-4">
          <div className="text-muted-foreground mb-2 text-xs">Brief text</div>
          <div className="flex-1 text-sm leading-6 whitespace-pre-wrap">{brief || "—"}</div>

          {text && text.length > brief.length && (
            <div className="mt-3">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="link" className="px-0 text-sm">
                    View full text
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="max-h-[60vh] max-w-[600px] overflow-auto text-sm whitespace-pre-wrap">
                  {editedText}
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>

        <div className="hidden items-center justify-center md:flex">
          <ArrowRight className="text-muted-foreground h-8 w-8" />
        </div>

        <div className="bg-card flex min-h-[180px] items-center justify-center rounded-xl border p-4">
          {!displayedAudioUrl && !isRunning && (
            <div className="text-muted-foreground text-center">
              <AudioWaveform className="mx-auto mb-2 h-10 w-10" />
              <p className="text-sm">Your MP3 will appear here when generated.</p>
            </div>
          )}

          {isRunning && (
            <div className="w-full">
              <div className="mb-3 flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-4 w-48" />
              </div>
              <Skeleton className="h-10 w-full rounded-md" />
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Skeleton className="h-6" />
                <Skeleton className="h-6" />
                <Skeleton className="h-6" />
              </div>
            </div>
          )}

          {displayedAudioUrl && !isRunning && (
            <div className="w-full">
              <audio
                controls
                className="w-full"
                src={proxyAudioUrl || displayedAudioUrl}
                onLoadedMetadata={() => setAudioReady(true)}
              />
              <div className="text-muted-foreground mt-1 text-xs">
                {audioReady
                  ? "Ready ✅ — you can download it from the player menu."
                  : "Preparing audio…"}
              </div>
            </div>
          )}
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
