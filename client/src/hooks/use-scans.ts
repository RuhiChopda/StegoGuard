import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { loadSettings } from "@/pages/Settings";

export function useScans() {
  return useQuery({
    queryKey: [api.scans.list.path],
    queryFn: async () => {
      const res = await fetch(api.scans.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch scans");
      return api.scans.list.responses[200].parse(await res.json());
    },
  });
}

export function useScan(id: number) {
  return useQuery({
    queryKey: [api.scans.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.scans.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch scan details");
      return api.scans.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useStats() {
  return useQuery({
    queryKey: [api.scans.stats.path],
    queryFn: async () => {
      const res = await fetch(api.scans.stats.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch system stats");
      return api.scans.stats.responses[200].parse(await res.json());
    },
    refetchInterval: 5000, // Live updates
  });
}

export function useUploadScan() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (file: File) => {
      const settings = loadSettings();
      const formData = new FormData();
      formData.append("file", file);

      const url = `${api.scans.upload.path}?threshold=${settings.riskThreshold}`;
      const res = await fetch(url, {
        method: api.scans.upload.method,
        body: formData,
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Upload failed");
      }

      return api.scans.upload.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.scans.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.scans.stats.path] });
      
      const isThreat = data.verdict === 'stego';
      toast({
        title: isThreat ? "THREAT DETECTED" : "Scan Complete",
        description: isThreat 
          ? `Steganography detected in ${data.filename}. Threat blocked.` 
          : `${data.filename} is clean.`,
        variant: isThreat ? "destructive" : "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });
}
