import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { ScrollArea } from "./components/ui/scroll-area";
import { Badge } from "./components/ui/badge";
import { Separator } from "./components/ui/separator";
import { cn } from "./lib/utils";
import { FileIcon, ArchiveIcon, InfoCircledIcon } from "@radix-ui/react-icons";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

type Status = "idle" | "running" | "success" | "error";

const allowedExtensions = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".xls",
  ".pptx",
  ".html",
  ".xml",
  ".json",
  ".csv",
  ".txt",
  ".ipynb",
  ".epub",
  ".msg",
  ".zip",
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".wav",
  ".mp3",
];

function summarizePath(path: string) {
  if (path.length <= 56) return path;
  const start = path.slice(0, 28);
  const end = path.slice(-20);
  return `${start}…${end}`;
}

function extractFilename(path: string): string {
  // Get the base filename from path
  const basename = path.split(/[\\/]/).pop() || "";
  // Remove extension
  const lastDot = basename.lastIndexOf(".");
  return lastDot > 0 ? basename.substring(0, lastDot) : basename;
}

export default function App() {
  const [sourcePath, setSourcePath] = useState("");
  const [destFolder, setDestFolder] = useState("");
  const [outputName, setOutputName] = useState("converted");
  const [status, setStatus] = useState<Status>("idle");
  const [messages, setMessages] = useState<string[]>([]);
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const devtoolsEnabled = Boolean(import.meta.env.VITE_ENABLE_DEVTOOLS);

  const extValid = useMemo(() => {
    if (!sourcePath) return false;
    const lower = sourcePath.toLowerCase();
    return allowedExtensions.some((ext) => lower.endsWith(ext));
  }, [sourcePath]);

  const filenameValid = true;
  const formValid = sourcePath && destFolder && extValid;

  useEffect(() => {
    const unlistenPromise = listen<string>("log", (event) => {
      setMessages((prev) => [...prev, event.payload]);
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten()).catch(() => undefined);
    };
  }, []);

  const handlePickSource = async () => {
    try {
      const result = await invoke<string | null>("pick_source", { startDir: destFolder || null });
      if (result) {
        setSourcePath(result);
        const filename = extractFilename(result);
        if (filename) setOutputName(filename);
      }
    } catch (err) {
      setMessages((prev) => [...prev, `Picker error: ${String(err)}`]);
    }
  };

  const handlePickDest = async () => {
    try {
      const result = await invoke<string | null>("pick_destination", { startDir: destFolder || null });
      if (result) setDestFolder(result);
    } catch (err) {
      setMessages((prev) => [...prev, `Picker error: ${String(err)}`]);
    }
  };

  const handleConvert = async () => {
    setStatus("running");
    setMessages([]);
    setShowErrorOverlay(false);
    try {
      const res = await invoke<{ ok: boolean; output_path: string; error?: string }>("convert_file", {
        req: {
          src: sourcePath,
          dest_dir: destFolder,
          out_name: outputName,
        },
      });

      if (!res.ok) {
        setStatus("error");
        setMessages((prev) => [...prev, `Error: ${res.error || "Conversion failed"}`]);
      } else {
        setStatus("success");
        setMessages([`Success. Output: ${res.output_path}`]);
      }
    } catch (err) {
      setStatus("error");
      setMessages((prev) => [...prev, `Invoke error: ${String(err)}`]);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container py-10">
        <div className="flex flex-col gap-6">
          {devtoolsEnabled && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => getCurrentWindow().openDevtools()}
              >
                Open Devtools
              </Button>
            </div>
          )}

          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="source">Source</Label>
                <div className="flex gap-3">
                  <Button variant="outline" type="button" className="shrink-0" onClick={handlePickSource}>
                    <FileIcon className="mr-2 h-4 w-4" /> File
                  </Button>
                  <Input
                    id="source"
                    placeholder="/path/to/document.pdf"
                    value={sourcePath}
                    onChange={(e) => {
                      const newPath = e.target.value;
                      setSourcePath(newPath);
                      const filename = extractFilename(newPath);
                      if (filename) setOutputName(filename);
                    }}
                  />
                </div>
                {!extValid && sourcePath && (
                  <p className="text-xs text-destructive">
                    Enter a supported extension (e.g., .pdf, .docx, .html, .csv, .ipynb, .epub).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="dest">Folder</Label>
                <div className="flex gap-3">
                  <Button variant="outline" type="button" className="shrink-0" onClick={handlePickDest}>
                    <ArchiveIcon className="mr-2 h-4 w-4" /> Output
                  </Button>
                  <Input
                    id="dest"
                    placeholder="/path/to/output"
                    value={destFolder}
                    onChange={(e) => setDestFolder(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="output">Output filename</Label>
                <div className="flex gap-3">
                  <Input
                    id="output"
                    placeholder="converted.md"
                    value={outputName}
                    onChange={(e) => setOutputName(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>Status:</span>
                  {status === "success" ? (
                    <Badge variant="outline">Success</Badge>
                  ) : status === "error" ? (
                    <Badge 
                      variant="destructive" 
                      className="cursor-pointer hover:opacity-80"
                      onClick={() => setShowErrorOverlay(true)}
                    >
                      Error
                    </Badge>
                  ) : status === "running" ? (
                    <Badge variant="secondary">Running…</Badge>
                  ) : (
                    <Badge variant="secondary">Idle</Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setShowAbout(true)}
                  >
                    <InfoCircledIcon className="h-4 w-4" />
                  </Button>
                </div>
                <Button type="button" disabled={!formValid || status === "running"} onClick={handleConvert}>
                  Convert
                </Button>
              </div>
            </div>
          </div>
        </div>

      {showErrorOverlay && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowErrorOverlay(false)}>
          <Card className="max-w-2xl w-full max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle>Error Details</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(messages.join('\n'));
                  }}
                >
                  Copy
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowErrorOverlay(false)}
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden">
              <ScrollArea className="h-full rounded-md border">
                <div className="space-y-2 p-4 text-sm font-mono">
                  {messages.map((line, idx) => (
                    <p key={idx} className="leading-relaxed break-all">
                      {line}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}

      {showAbout && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowAbout(false)}>
          <Card className="max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <CardHeader>
              <CardTitle>About MarkItDown Desktop</CardTitle>
              <CardDescription>Version 0.1.0</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Desktop app for converting various file formats to Markdown.
                </p>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Built on MarkItDown</h3>
                <p className="text-xs text-muted-foreground">
                  This application uses the MarkItDown Python library developed by Microsoft's AutoGen team.
                </p>
                <a 
                  href="https://github.com/microsoft/markitdown"
                  className="text-xs text-primary hover:underline block"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open('https://github.com/microsoft/markitdown', '_blank');
                  }}
                >
                  github.com/microsoft/markitdown
                </a>
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">License</h3>
                <p className="text-xs text-muted-foreground">
                  Licensed under the MIT License
                </p>
              </div>
              
              <div className="flex justify-end pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAbout(false)}
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
