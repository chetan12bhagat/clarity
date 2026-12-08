"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { RecentItem, StudyNote } from "@/lib/types";

export type ColorSchemePref = "light dark" | "light" | "dark";

interface LocalStudyState {
  facultyId: string;
  programmeId: string;
  termId: string;
  branchId: string;
  year: number;
  semester: number;
  examDate: string;
  examLabel: string;
  onboarded: boolean;
  bookmarkPaperIds: string[];
  bookmarkTopicIds: string[];
  completedUnitIds: string[];
  notes: StudyNote[];
  recentlyViewed: RecentItem[];
  offlinePdfUrls: string[];
}

const DEFAULT_STUDY_STATE: LocalStudyState = {
  facultyId: "fac-feat",
  programmeId: "prog-btech",
  termId: "term-btech-4",
  branchId: "22222222-0001-4000-8000-000000000001", // Computer Engineering
  year: 2,
  semester: 4,
  examDate: "2026-12-22",
  examLabel: "End-Semester Exams",
  onboarded: false,
  bookmarkPaperIds: ["77777777-0001-4000-8000-000000000001"],
  bookmarkTopicIds: ["66666666-0003-4000-8000-000000000003"],
  completedUnitIds: ["55555555-0001-4000-8000-000000000001"],
  notes: [
    {
      id: "local-note-1",
      user_id: "local",
      subject_id: "33333333-0001-4000-8000-000000000001",
      paper_id: null,
      topic_id: "66666666-0003-4000-8000-000000000003",
      title: "Banker's Algorithm checklist",
      content:
        "Always calculate Need = Max - Allocation first, then compare Need[i] <= Work before releasing Allocation[i].",
      updated_at: "2026-12-01T09:00:00Z",
      subject_name: "Operating Systems",
    },
  ],
  recentlyViewed: [
    {
      id: "recent-1",
      item_type: "subject",
      label: "Operating Systems (CS401)",
      href: "/subjects/operating-systems",
      viewed_at: "2026-12-04T09:00:00Z",
    },
    {
      id: "recent-2",
      item_type: "paper",
      label: "Operating Systems — End-Sem May 2024",
      href: "/subjects/operating-systems?tab=papers",
      viewed_at: "2026-12-03T18:00:00Z",
    },
  ],
  offlinePdfUrls: [],
};

interface PreferencesContextValue {
  scheme: ColorSchemePref;
  resolvedTheme: "light" | "dark";
  toggleTheme: () => void;
  setScheme: (next: ColorSchemePref) => void;
  lowData: boolean;
  toggleLowData: () => void;
  isOnline: boolean;
  studyState: LocalStudyState;
  updateStudyState: (updater: (prev: LocalStudyState) => LocalStudyState) => void;
  recordRecentView: (item: Omit<RecentItem, "id" | "viewed_at">) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const STUDY_STORAGE_KEY = "clarity-study-state-v1";
const LOW_DATA_KEY = "clarity-low-data";

const subscribeOnline = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const subscribeDarkMedia = (callback: () => void) => {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
};

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [scheme, setSchemeState] = useState<ColorSchemePref>("light dark");
  const [lowData, setLowData] = useState(false);
  const [studyState, setStudyState] = useState<LocalStudyState>(DEFAULT_STUDY_STATE);

  const systemDark = useSyncExternalStore(
    subscribeDarkMedia,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false
  );

  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedScheme = localStorage.getItem("color-scheme");
        if (savedScheme === "light" || savedScheme === "dark") {
          setSchemeState(savedScheme);
          const meta = document.querySelector('meta[name="color-scheme"]');
          if (meta) meta.setAttribute("content", savedScheme);
        }

        const savedLowData = localStorage.getItem(LOW_DATA_KEY) === "true";
        setLowData(savedLowData);
        document.documentElement.dataset.lowData = savedLowData ? "true" : "false";

        const rawStudy = localStorage.getItem(STUDY_STORAGE_KEY);
        if (rawStudy) {
          const parsed = JSON.parse(rawStudy) as Partial<LocalStudyState>;
          setStudyState((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // Ignore storage access failures
      }
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const next = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
        setSchemeState(next);
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute("content", next);
      }
    };
    window.addEventListener("storage", onStorage);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const resolvedTheme: "light" | "dark" =
    scheme === "light dark" ? (systemDark ? "dark" : "light") : scheme;

  const setScheme = (next: ColorSchemePref) => {
    setSchemeState(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", next);
    try {
      if (next === "light dark") {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", next);
      }
    } catch {
      // Ignore
    }
  };

  const toggleTheme = () => {
    const target: "light" | "dark" = resolvedTheme === "dark" ? "light" : "dark";
    const systemMatchesTarget = (systemDark ? "dark" : "light") === target;
    setScheme(systemMatchesTarget ? "light dark" : target);
  };

  const toggleLowData = () => {
    setLowData((prev) => {
      const next = !prev;
      document.documentElement.dataset.lowData = next ? "true" : "false";
      try {
        localStorage.setItem(LOW_DATA_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const updateStudyState = (updater: (prev: LocalStudyState) => LocalStudyState) => {
    setStudyState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const recordRecentView = (item: Omit<RecentItem, "id" | "viewed_at">) => {
    updateStudyState((prev) => {
      const filtered = prev.recentlyViewed.filter((r) => r.href !== item.href);
      const nextItem: RecentItem = {
        ...item,
        id: `${Date.now()}`,
        viewed_at: new Date().toISOString(),
      };
      return {
        ...prev,
        recentlyViewed: [nextItem, ...filtered].slice(0, 6),
      };
    });
  };

  return (
    <PreferencesContext.Provider
      value={{
        scheme,
        resolvedTheme,
        toggleTheme,
        setScheme,
        lowData,
        toggleLowData,
        isOnline,
        studyState,
        updateStudyState,
        recordRecentView,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
