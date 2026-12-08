"use client";

import { useAudioPlayer } from "@/components/providers/AudioPlayerProvider";
import { lazy, Suspense } from "react";

const LazyAudioPlayer = lazy(() => import("@/components/AudioPlayer"));

export default function AudioPlayerRoot() {
  const { currentAudio, setCurrentAudio } = useAudioPlayer();

  if (!currentAudio) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <LazyAudioPlayer
        videoUrl={currentAudio.url}
        title={currentAudio.title}
        thumbnail={currentAudio.thumbnail}
        date={currentAudio.publishedAt}
        onClose={() => setCurrentAudio(null)}
      />
    </Suspense>
  );
}
