"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { updateEntry } from "@/features/entries/actions";
import { clearDraft, readDraft, restoreDecision, writeDraft, type EntryFields } from "../draft";

const DEBOUNCE_MS = 1500;

export type SaveStatus =
  { kind: "saved"; at: string } | { kind: "saving" } | { kind: "error" } | { kind: "conflict" };

type Options = { id: string; initial: EntryFields; updatedAt: string };

// ENT-6, ENT-7: simpan otomatis 1,5 detik setelah berhenti mengetik. Setiap perubahan juga
// disalin ke localStorage, jadi tulisan aman saat offline, gagal kirim, atau terkunci otomatis
export function useAutosave({ id, initial, updatedAt }: Options) {
  // EditorScreen hanya dirender di klien (ssr: false), jadi localStorage aman dibaca di sini
  const [start] = useState(() => {
    const draft = readDraft(localStorage, id);
    const decision = restoreDecision(draft, { ...initial, updatedAt });
    if (decision === "none") {
      clearDraft(localStorage, id);
      return { fields: initial, decision };
    }
    return { fields: draft ?? initial, decision };
  });

  const [fields, setFields] = useState<EntryFields>(start.fields);
  const [status, setStatus] = useState<SaveStatus>(
    start.decision === "conflict" ? { kind: "conflict" } : { kind: "saved", at: updatedAt },
  );

  const fieldsRef = useRef(fields);
  const updatedAtRef = useRef(updatedAt);
  // naik setiap ada perubahan; draf hanya dihapus bila tidak ada perubahan baru selama menyimpan
  const versionRef = useRef(0);
  const savedVersionRef = useRef(start.decision === "none" ? 0 : -1);
  const conflictRef = useRef(start.decision === "conflict");
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const save = useCallback(
    async (force = false): Promise<void> => {
      clearTimeout(timerRef.current);
      if (conflictRef.current && !force) return;
      if (inFlightRef.current) {
        await inFlightRef.current;
        if (versionRef.current === savedVersionRef.current && !force) return;
      }

      const version = versionRef.current;
      const current = fieldsRef.current;
      setStatus({ kind: "saving" });

      const run = (async () => {
        try {
          const result = await updateEntry({
            id,
            updatedAt: updatedAtRef.current,
            force,
            ...current,
          });
          if ("conflict" in result) {
            conflictRef.current = true;
            setStatus({ kind: "conflict" });
            return;
          }
          if ("error" in result) {
            setStatus({ kind: "error" });
            return;
          }
          conflictRef.current = false;
          updatedAtRef.current = result.updatedAt;
          savedVersionRef.current = version;
          if (versionRef.current === version) {
            clearDraft(localStorage, id);
            setStatus({ kind: "saved", at: result.updatedAt });
          } else {
            // ada ketikan baru selama menyimpan: draf diperbarui ke versi server terbaru
            writeDraft(localStorage, id, {
              ...fieldsRef.current,
              baseUpdatedAt: result.updatedAt,
            });
          }
        } catch {
          // offline atau server tidak terjangkau; draf tetap di perangkat
          setStatus({ kind: "error" });
        }
      })();

      inFlightRef.current = run;
      await run;
      inFlightRef.current = null;
    },
    [id],
  );

  const update = useCallback(
    (patch: Partial<EntryFields>) => {
      const next = { ...fieldsRef.current, ...patch };
      fieldsRef.current = next;
      versionRef.current += 1;
      setFields(next);
      writeDraft(localStorage, id, { ...next, baseUpdatedAt: updatedAtRef.current });
      if (conflictRef.current) return;
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void save(), DEBOUNCE_MS);
    },
    [id, save],
  );

  const pending = useCallback(() => versionRef.current !== savedVersionRef.current, []);

  // dipanggil sebelum meninggalkan editor ("selesai", kembali); true = semua sudah terkirim
  const flush = useCallback(async () => {
    if (pending() && !conflictRef.current) await save();
    return !pending();
  }, [pending, save]);

  // draf yang dipulihkan langsung dikirim; kirim ulang saat jaringan kembali (ENT-7)
  useEffect(() => {
    if (start.decision === "apply") void save();
    const onOnline = () => {
      if (pending()) void save();
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      clearTimeout(timerRef.current);
    };
  }, [start.decision, save, pending]);

  return {
    fields,
    status,
    update,
    flush,
    retry: () => void save(),
    overwrite: () => void save(true),
  };
}
