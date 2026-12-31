import { Plus } from 'lucide-react';
import type { ConceptDropStory } from '../types/teachgram';

interface StoriesStripProps {
  stories: ConceptDropStory[];
  viewedStoryIds: Set<string>;
  userInitials: string | null;
  onOpenStory: (story: ConceptDropStory) => void;
  onCreateStory: () => void;
}

export function StoriesStrip({
  stories,
  viewedStoryIds,
  userInitials,
  onOpenStory,
  onCreateStory,
}: StoriesStripProps) {
  return (
    <section aria-label="60-second concept drops" className="py-2">
      <div className="flex items-start gap-4 overflow-x-auto pb-2 no-scrollbar">
        {/* Your Story Ring */}
        <button
          type="button"
          onClick={onCreateStory}
          className="group flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <div className="relative w-[66px] h-[66px] rounded-full border border-neutral-200 p-[3px] transition-transform duration-150 group-hover:scale-105">
            <div className="w-full h-full rounded-full bg-neutral-100 text-neutral-900 font-display text-sm font-semibold flex items-center justify-center">
              {userInitials || 'TG'}
            </div>
            <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-blue-500 text-white border-2 border-white flex items-center justify-center">
              <Plus className="w-3 h-3 stroke-[2.5]" />
            </span>
          </div>
          <span className="text-xs text-neutral-600 truncate w-full text-center">
            Your story
          </span>
        </button>

        {stories.map((story) => {
          const viewed = viewedStoryIds.has(story.id);
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(story)}
              className="group flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
            >
              <div
                className={`w-[66px] h-[66px] rounded-full p-[2.5px] transition-transform duration-150 group-hover:scale-105 ${
                  viewed
                    ? 'bg-neutral-300'
                    : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600'
                }`}
              >
                <div className="relative w-full h-full rounded-full bg-white p-[2.5px] flex items-center justify-center">
                  {story.mediaType === 'image' && story.mediaUrl ? (
                    <img
                      src={story.mediaUrl}
                      alt={story.mediaAlt || story.educatorName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-neutral-900 text-white font-display text-sm font-semibold flex items-center justify-center">
                      {story.avatarInitials}
                    </div>
                  )}
                  {story.mediaType === 'video' && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 px-1 py-0.5 rounded bg-neutral-900 text-white text-[8px] font-semibold leading-none border border-white"
                    >
                      VID
                    </span>
                  )}
                </div>
              </div>
              <span className="text-xs text-neutral-800 truncate w-full text-center">
                {story.educatorHandle}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

