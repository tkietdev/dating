/* ==========================================================================
   StoriesBar — Reference-image inspired horizontal Stories strip
   ========================================================================== */
import React from 'react';
import { Plus } from 'lucide-react';
import Avatar from '../common/Avatar';
import { useAppStore } from '../../hooks/useAppStore';

export default function StoriesBar() {
  const { stories, setStoryViewerIndex, setShowCreateStory } = useAppStore();

  return (
    <div className="stories-bar hide-scrollbar" aria-label="Tin 24h">
      {/* Add Story Circle (Matches left screen of reference image) */}
      <button
        type="button"
        className="story-item"
        onClick={() => setShowCreateStory(true)}
      >
        <div className="story-add-circle">
          <Plus size={24} strokeWidth={2.5} />
        </div>
        <span className="story-name">Thêm tin</span>
      </button>

      {stories.map((st, idx) => (
        <button
          key={st.id}
          type="button"
          className="story-item"
          onClick={() => setStoryViewerIndex(idx)}
        >
          <Avatar profile={st.author} size={54} ring seen={st.seen} />
          <span className="story-name">
            {(st.author?.display_name || 'Sinh viên').split(' ').slice(-1)[0]}
          </span>
        </button>
      ))}
    </div>
  );
}
