/* ==========================================================================
   ChatPage — Modern Split-View Messages + Incoming Likes + Global Lobby
   Preserves 100% existing chat features: Incoming Likes, Matches Strip,
   DM Chat with Reply/Emoji/Sticker/GIF/Unmatch/Block/Report, & Sảnh chung!
   ========================================================================== */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
  Globe2,
  Heart,
  MessageCircle,
  MoreVertical,
  RefreshCw,
  Search,
  Send,
  Smile,
  Sparkles,
  VenetianMask,
  X,
} from 'lucide-react';
import Avatar from '../components/common/Avatar';
import EmptyState from '../components/common/EmptyState';
import MessageBubble from '../components/chat/MessageBubble';
import MediaPickerModal from '../components/chat/MediaPickerModal';
import ChatOptionsModal from '../components/chat/ChatOptionsModal';
import IcebreakerModal from '../components/chat/IcebreakerModal';
import { useAppStore } from '../hooks/useAppStore';
import { useToast } from '../hooks/useToast';
import {
  apiGetMessages,
  apiMarkRead,
  apiPushDemoAutoReply,
  apiSendMessage,
  isDemoMode,
} from '../services/api';
import {
  calcAge,
  formatMessagePreview,
  formatPresence,
  formatTimeShort,
} from '../utils/formatters';

export default function ChatPage() {
  const {
    user,
    profile,
    isAdmin,
    schools,
    matches,
    incomingLikes,
    globalMessages,
    activeMatchId,
    setActiveMatchId,
    chatMode,
    setChatMode,
    setActiveTab,
    openProfileModal,
    swipeUser,
    refreshMatches,
    refreshGlobalMessages,
    sendGlobalMessage,
    deleteGlobalMessage,
    unmatchConversation,
    blockUser,
    setReportTarget,
  } = useAppStore();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [dmMessages, setDmMessages] = useState([]);
  const [dmInput, setDmInput] = useState('');
  const [dmReply, setDmReply] = useState(null);

  const [globalInput, setGlobalInput] = useState('');
  const [globalReply, setGlobalReply] = useState(null);
  const [globalAnon, setGlobalAnon] = useState(() => {
    try {
      return localStorage.getItem('hhmt_global_anon') === '1';
    } catch {
      return false;
    }
  });

  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showChatOptions, setShowChatOptions] = useState(false);
  const [showIcebreaker, setShowIcebreaker] = useState(false);
  const [highlightId, setHighlightId] = useState(null);

  const dmEndRef = useRef(null);
  const globalEndRef = useRef(null);

  const activeMatch = useMemo(
    () => matches.find((m) => m.match_id === activeMatchId) || null,
    [matches, activeMatchId]
  );

  // Load DM messages whenever activeMatch changes
  const loadDm = async (matchId) => {
    if (!matchId) return;
    try {
      const msgs = await apiGetMessages(matchId);
      setDmMessages(msgs);
      await apiMarkRead(user.id, matchId);
      await refreshMatches(user.id, schools, false);
    } catch {
      toast('Không tải được tin nhắn.', 'bad');
    }
  };

  useEffect(() => {
    if (chatMode === 'dm' && activeMatchId) {
      loadDm(activeMatchId);
      setDmReply(null);
    }
  }, [chatMode, activeMatchId]);

  // Auto-refresh open DM messages when live 8s polling detects a new message
  useEffect(() => {
    if (chatMode === 'dm' && activeMatchId && activeMatch?.last_message_at) {
      apiGetMessages(activeMatchId)
        .then(async (msgs) => {
          setDmMessages(msgs);
          if (Number(activeMatch.unread_count) > 0) {
            await apiMarkRead(user.id, activeMatchId);
            await refreshMatches(user.id, schools, false);
          }
        })
        .catch(() => {});
    }
  }, [chatMode, activeMatchId, activeMatch?.last_message_at]);

  useEffect(() => {
    if (chatMode === 'global') {
      refreshGlobalMessages();
    }
  }, [chatMode]);

  useEffect(() => {
    dmEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages.length, activeMatchId]);

  useEffect(() => {
    globalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [globalMessages.length, chatMode]);

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter((m) =>
      `${m.display_name || ''} ${m.school_name || ''} ${m.last_message || ''}`.toLowerCase().includes(q)
    );
  }, [matches, search]);

  const dmById = useMemo(() => new Map(dmMessages.map((m) => [m.id, m])), [dmMessages]);

  const jumpToMessage = (idAttr) => {
    const el = document.getElementById(idAttr);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(idAttr);
    setTimeout(() => setHighlightId(null), 1300);
  };

  const handleSendDm = async (contentOverride = null, replyOverride = undefined) => {
    if (!activeMatch) return;
    const text = (contentOverride ?? dmInput).trim();
    if (!text) return;
    const replyId = replyOverride !== undefined ? replyOverride : (dmReply?.id || null);
    if (!contentOverride) setDmInput('');
    setDmReply(null);

    try {
      await apiSendMessage(user.id, activeMatch.match_id, text, replyId);
      const msgs = await apiGetMessages(activeMatch.match_id);
      setDmMessages(msgs);
      await refreshMatches(user.id, schools, false);

      // Friendly auto-reply in local demo mode on first user message
      if (isDemoMode() && msgs.filter((m) => m.sender_id === user.id).length === 1) {
        const targetMatchId = activeMatch.match_id;
        const partnerId = activeMatch.partner_id;
        setTimeout(async () => {
          await apiPushDemoAutoReply(targetMatchId, partnerId, profile?.display_name);
          const refreshed = await apiGetMessages(targetMatchId);
          setDmMessages(refreshed);
          await apiMarkRead(user.id, targetMatchId);
          await refreshMatches(user.id, schools, false);
        }, 850);
      }
    } catch (err) {
      toast(err.message || 'Không gửi được tin nhắn.', 'bad');
    }
  };

  const handleSendGlobal = async (contentOverride = null) => {
    const text = (contentOverride ?? globalInput).trim();
    if (!text) return;
    const replyId = globalReply?.id || null;
    if (!contentOverride) setGlobalInput('');
    setGlobalReply(null);
    try {
      await sendGlobalMessage(text, globalAnon, replyId);
    } catch (err) {
      toast(err.message || 'Không gửi được tin nhắn Sảnh chung.', 'bad');
    }
  };

  const toggleAnon = () => {
    const next = !globalAnon;
    setGlobalAnon(next);
    try {
      localStorage.setItem('hhmt_global_anon', next ? '1' : '0');
    } catch {}
    toast(next ? 'Đã bật chế độ chat ẩn danh 🎭' : 'Đã tắt chế độ chat ẩn danh.', 'ok');
  };

  const inMobileRoom = chatMode === 'global' || Boolean(activeMatch);
  const partnerPresence = formatPresence(activeMatch?.last_seen);

  return (
    <section className={`chat-shell ${inMobileRoom ? 'in-room' : ''}`} aria-label="Tin nhắn và Tương hợp">
      {/* Left Conversations Sidebar */}
      <div className="chat-sidebar">
        <div style={{ padding: 14, borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>Tin nhắn</h2>
            <span className="badge badge-primary">{matches.length} tương hợp</span>
          </div>

          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${chatMode === 'dm' ? 'active' : ''}`}
              onClick={() => setChatMode('dm')}
            >
              <MessageCircle size={15} />
              <span>Riêng tư</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${chatMode === 'global' ? 'active' : ''}`}
              onClick={() => {
                setChatMode('global');
                setActiveMatchId(null);
              }}
            >
              <Globe2 size={15} />
              <span>Sảnh chung</span>
            </button>
          </div>

          <div className="search-input-wrap">
            <Search size={15} />
            <input
              className="input"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm cuộc trò chuyện..."
              style={{ paddingTop: 8, paddingBottom: 8, fontSize: 13 }}
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Incoming Likes Section ("Đã thích bạn") */}
          {incomingLikes.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px 8px' }}>
                <span className="text-xs font-bold" style={{ color: 'var(--primary)', letterSpacing: '0.03em' }}>
                  ĐÃ THÍCH BẠN ({incomingLikes.length})
                </span>
                <Sparkles size={13} color="var(--primary)" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {incomingLikes.map((item) => (
                  <div
                    key={item.swiper_id}
                    className="card card-compact"
                    style={{ padding: 11, background: 'var(--bg)' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <Avatar profile={item} size={42} ring onClick={() => openProfileModal(item)} />
                      <button
                        type="button"
                        onClick={() => openProfileModal(item)}
                        style={{ flex: 1, minWidth: 0, textAlign: 'left' }}
                      >
                        <div className="font-bold text-sm truncate">
                          {item.display_name}, {calcAge(item.birth_year)}
                          {item.super_like ? ' ⭐' : ''}
                        </div>
                        <div className="text-xs text-muted truncate">
                          {[item.school_name, item.city].filter(Boolean).join(' • ')}
                        </div>
                      </button>
                    </div>
                    {item.intro_message && (
                      <p
                        className="text-xs"
                        style={{
                          padding: '7px 10px',
                          borderRadius: 10,
                          background: 'var(--primary-soft)',
                          color: 'var(--text)',
                          marginBottom: 8,
                          fontStyle: 'italic',
                        }}
                      >
                        “{item.intro_message}”
                      </p>
                    )}
                    <div className="grid-2" style={{ gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          await swipeUser({ id: item.swiper_id, ...item }, false);
                          await refreshMatches(user.id, schools, false);
                        }}
                      >
                        Bỏ qua
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={async () => {
                          await swipeUser({ id: item.swiper_id, ...item }, true);
                          await refreshMatches(user.id, schools, false);
                        }}
                      >
                        <Heart size={13} fill="currentColor" />
                        <span>Thích lại</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Matches Horizontal Strip */}
          {matches.length > 0 && (
            <div>
              <div className="text-xs font-bold text-muted" style={{ padding: '0 4px 8px' }}>
                TƯƠNG HỢP MỚI
              </div>
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }} className="hide-scrollbar">
                {matches.map((m) => (
                  <button
                    key={m.match_id}
                    type="button"
                    onClick={() => {
                      setChatMode('dm');
                      setActiveMatchId(m.match_id);
                    }}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 58, flexShrink: 0 }}
                  >
                    <Avatar
                      profile={m}
                      size={48}
                      ring={m.match_id === activeMatchId}
                      online={formatPresence(m.last_seen).online}
                    />
                    <span className="text-xs font-bold truncate" style={{ width: '100%' }}>
                      {m.display_name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation List */}
          <div>
            <div className="text-xs font-bold text-muted" style={{ padding: '0 4px 6px' }}>
              CUỘC TRÒ CHUYỆN
            </div>
            {filteredMatches.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '22px 10px' }}>
                <p className="text-sm text-muted" style={{ marginBottom: 10 }}>
                  Chưa có cuộc trò chuyện nào.
                </p>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setActiveTab('discover')}
                >
                  Đi quẹt tìm Match
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {filteredMatches.map((m) => {
                  const presence = formatPresence(m.last_seen);
                  const preview = m.last_message
                    ? `${m.last_sender_id === user?.id ? 'Bạn: ' : ''}${formatMessagePreview(m.last_message)}`
                    : `Đã tương hợp • ${m.school_name || ''}`;
                  return (
                    <button
                      key={m.match_id}
                      type="button"
                      className={`chat-row ${chatMode === 'dm' && activeMatchId === m.match_id ? 'active' : ''}`}
                      onClick={() => {
                        setChatMode('dm');
                        setActiveMatchId(m.match_id);
                      }}
                    >
                      <Avatar profile={m} size={46} online={presence.online} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span className="font-bold text-sm truncate">{m.display_name}</span>
                          <span className="text-xs text-muted">
                            {formatTimeShort(m.last_message_at || m.matched_at)}
                          </span>
                        </div>
                        <div className="text-xs text-secondary truncate" style={{ marginTop: 2 }}>
                          {preview}
                        </div>
                      </div>
                      {Number(m.unread_count) > 0 && (
                        <span className="sidebar-badge">{m.unread_count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Chat Room Panel (DM or Global Lobby) */}
      <div className="chat-room-panel">
        {chatMode === 'global' ? (
          <>
            {/* Global Lobby Header */}
            <header
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="icon-circle"
                style={{ width: 34, height: 34 }}
                onClick={() => setChatMode('dm')}
                aria-label="Quay lại danh sách"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="brand-logo" style={{ width: 38, height: 38 }}>
                <Globe2 size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="font-bold truncate">Sảnh chung Huế &amp; Đà Nẵng</div>
                <div className="text-xs text-muted truncate">
                  Trò chuyện cởi mở cùng sinh viên tất cả các trường
                </div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${globalAnon ? 'btn-primary' : 'btn-ghost'}`}
                onClick={toggleAnon}
                title="Bật/tắt chat ẩn danh"
              >
                <VenetianMask size={15} />
                <span>Ẩn danh</span>
              </button>
              <button
                type="button"
                className="icon-circle"
                style={{ width: 34, height: 34 }}
                onClick={refreshGlobalMessages}
                title="Làm mới"
              >
                <RefreshCw size={15} />
              </button>
            </header>

            {/* Global Messages */}
            <div className="chat-messages-scroll">
              {globalMessages.length === 0 ? (
                <EmptyState
                  icon={<Globe2 size={24} />}
                  title="Sảnh chung đang chờ bạn mở lời!"
                  description="Hãy gửi lời chào đầu tiên đến sinh viên Huế & Đà Nẵng nhé."
                />
              ) : (
                globalMessages.map((m) => {
                  const mine = m.is_mine === true || m.sender_id === user?.id;
                  const masked = Boolean(m.is_anonymous && (!m.sender_id || (!mine && !isAdmin)));
                  const idAttr = `gm-${m.id}`;
                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        gap: 8,
                        alignItems: 'flex-end',
                        justifyContent: mine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      {!mine && (
                        masked ? (
                          <div
                            className="avatar"
                            style={{ width: 34, height: 34, background: '#475569', fontSize: 16 }}
                            title="Sinh viên ẩn danh"
                          >
                            🎭
                          </div>
                        ) : (
                          <Avatar
                            profile={m}
                            size={34}
                            onClick={() =>
                              openProfileModal({
                                id: m.sender_id,
                                display_name: m.display_name,
                                city: m.city,
                                school_name: m.school_name,
                                avatar_url: m.avatar_url,
                              })
                            }
                          />
                        )
                      )}

                      <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start' }}>
                        {!mine && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, paddingLeft: 2 }}>
                            <button
                              type="button"
                              className="text-xs font-bold"
                              onClick={() => {
                                if (masked) toast('Tin nhắn ẩn danh — không hiển thị hồ sơ.');
                                else openProfileModal({ id: m.sender_id, ...m });
                              }}
                            >
                              {masked ? 'Sinh viên ẩn danh' : m.display_name || 'Sinh viên'}
                            </button>
                            {!masked && m.city && (
                              <span className="badge badge-primary" style={{ padding: '1px 7px', fontSize: 10 }}>
                                {m.city === 'Huế' ? 'Huế' : 'ĐN'}
                              </span>
                            )}
                          </div>
                        )}

                        <MessageBubble
                          idAttr={idAttr}
                          mine={mine}
                          content={m.content}
                          createdAt={m.created_at}
                          isAnon={m.is_anonymous}
                          quoteName={m.reply_sender_name}
                          quoteContent={m.reply_content}
                          onJumpQuote={() => jumpToMessage(`gm-${m.reply_to_id}`)}
                          onReply={() => setGlobalReply(m)}
                          onAnswerGame={(answerText) => handleSendGlobal(answerText)}
                          onDelete={
                            mine || isAdmin
                              ? () => {
                                  if (confirm('Xóa tin nhắn này?')) deleteGlobalMessage(m.id);
                                }
                              : undefined
                          }
                          highlighted={highlightId === idAttr}
                        />
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={globalEndRef} />
            </div>

            {globalReply && (
              <div className="reply-bar">
                <div className="truncate">
                  <strong>
                    Trả lời {globalReply.sender_id === user?.id ? 'chính mình' : globalReply.display_name}:
                  </strong>{' '}
                  {formatMessagePreview(globalReply.content)}
                </div>
                <button type="button" onClick={() => setGlobalReply(null)}>
                  <X size={16} />
                </button>
              </div>
            )}

            <form
              className="chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendGlobal();
              }}
            >
              <button
                type="button"
                className="icon-circle"
                style={{ width: 38, height: 38 }}
                onClick={() => setShowMediaPicker(true)}
                title="Emoji, Sticker, GIF"
              >
                <Smile size={19} />
              </button>
              <button
                type="button"
                className="icon-circle"
                style={{ width: 38, height: 38, color: 'var(--primary)' }}
                onClick={() => setShowIcebreaker(true)}
                title="Mini game phá băng (Thật hay Thách / Chọn 1 trong 2)"
                aria-label="Mini game phá băng"
              >
                <Gamepad2 size={19} />
              </button>
              <input
                className="input"
                value={globalInput}
                onChange={(e) => setGlobalInput(e.target.value)}
                maxLength={500}
                placeholder={
                  globalAnon ? '🎭 Nhắn ẩn danh cho cả sảnh...' : 'Nhắn gì đó cho sinh viên Huế & Đà Nẵng...'
                }
                style={{ borderRadius: 'var(--r-full)', paddingTop: 9, paddingBottom: 9 }}
              />
              <button type="submit" className="icon-circle primary" aria-label="Gửi tin nhắn">
                <Send size={16} />
              </button>
            </form>
          </>
        ) : activeMatch ? (
          <>
            {/* DM Room Header */}
            <header
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="icon-circle"
                style={{ width: 34, height: 34 }}
                onClick={() => setActiveMatchId(null)}
                aria-label="Quay lại"
              >
                <ArrowLeft size={16} />
              </button>

              <button
                type="button"
                onClick={() =>
                  openProfileModal({
                    id: activeMatch.partner_id,
                    ...activeMatch,
                  })
                }
                style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0, textAlign: 'left' }}
              >
                <Avatar profile={activeMatch} size={40} online={partnerPresence.online} />
                <div style={{ minWidth: 0 }}>
                  <div className="font-bold truncate">{activeMatch.display_name}</div>
                  <div className="text-xs text-muted truncate">
                    {partnerPresence.text
                      ? `${partnerPresence.online ? '● ' : ''}${partnerPresence.text} • ${activeMatch.school_name || ''}`
                      : [activeMatch.school_name, activeMatch.city].filter(Boolean).join(' • ')}
                  </div>
                </div>
              </button>

              <button
                type="button"
                className="icon-circle"
                style={{ width: 34, height: 34 }}
                onClick={() => setShowChatOptions(true)}
                title="Tùy chọn cuộc trò chuyện"
              >
                <MoreVertical size={16} />
              </button>
            </header>

            {/* DM Messages */}
            <div className="chat-messages-scroll">
              {dmMessages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', padding: 24 }}>
                  <Avatar profile={activeMatch} size={68} ring style={{ margin: '0 auto 10px' }} />
                  <h4 style={{ fontSize: 16, fontWeight: 800 }}>
                    Bạn và {activeMatch.display_name} đã tương hợp!
                  </h4>
                  <p className="text-sm text-muted" style={{ marginTop: 4, marginBottom: 14 }}>
                    Hãy gửi một sticker hoặc chơi mini game phá băng nhé 👋
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowIcebreaker(true)}
                  >
                    <Gamepad2 size={15} />
                    <span>Chơi Thật hay Thách / Chọn 1 trong 2</span>
                  </button>
                </div>
              ) : (
                dmMessages.map((msg) => {
                  const mine = msg.sender_id === user?.id;
                  const orig = msg.reply_to_id ? dmById.get(msg.reply_to_id) : null;
                  const idAttr = `dm-${msg.id}`;
                  return (
                    <MessageBubble
                      key={msg.id}
                      idAttr={idAttr}
                      mine={mine}
                      content={msg.content}
                      createdAt={msg.created_at}
                      quoteName={
                        orig
                          ? orig.sender_id === user?.id
                            ? 'Bạn'
                            : activeMatch.display_name
                          : undefined
                      }
                      quoteContent={orig?.content}
                      onJumpQuote={() => orig && jumpToMessage(`dm-${orig.id}`)}
                      onReply={() => setDmReply(msg)}
                      onAnswerGame={(answerText) => handleSendDm(answerText, msg.id)}
                      highlighted={highlightId === idAttr}
                    />
                  );
                })
              )}
              <div ref={dmEndRef} />
            </div>

            {dmReply && (
              <div className="reply-bar">
                <div className="truncate">
                  <strong>
                    Trả lời {dmReply.sender_id === user?.id ? 'chính mình' : activeMatch.display_name}:
                  </strong>{' '}
                  {formatMessagePreview(dmReply.content)}
                </div>
                <button type="button" onClick={() => setDmReply(null)}>
                  <X size={16} />
                </button>
              </div>
            )}

            <form
              className="chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendDm();
              }}
            >
              <button
                type="button"
                className="icon-circle"
                style={{ width: 38, height: 38 }}
                onClick={() => setShowMediaPicker(true)}
                title="Emoji, Sticker, GIF"
              >
                <Smile size={19} />
              </button>
              <button
                type="button"
                className="icon-circle"
                style={{ width: 38, height: 38, color: 'var(--primary)' }}
                onClick={() => setShowIcebreaker(true)}
                title="Mini game phá băng (Thật hay Thách / Chọn 1 trong 2)"
                aria-label="Mini game phá băng"
              >
                <Gamepad2 size={19} />
              </button>
              <input
                className="input"
                value={dmInput}
                onChange={(e) => setDmInput(e.target.value)}
                maxLength={2000}
                placeholder={`Nhắn tin cho ${activeMatch.display_name}...`}
                style={{ borderRadius: 'var(--r-full)', paddingTop: 9, paddingBottom: 9 }}
              />
              <button type="submit" className="icon-circle primary" aria-label="Gửi tin nhắn">
                <Send size={16} />
              </button>
            </form>
          </>
        ) : (
          <div style={{ margin: 'auto', padding: 24 }}>
            <EmptyState
              icon={<MessageCircle size={28} />}
              title="Chọn một cuộc trò chuyện"
              description="Chọn người bạn đã tương hợp bên trái hoặc ghé Sảnh chung để làm quen sinh viên Huế & Đà Nẵng."
              actionLabel="Vào Sảnh chung"
              onAction={() => setChatMode('global')}
            />
          </div>
        )}
      </div>

      {/* Media Picker & Chat Options Modals */}
      <MediaPickerModal
        open={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onPickEmoji={(em) => {
          if (chatMode === 'global') setGlobalInput((s) => s + em);
          else setDmInput((s) => s + em);
        }}
        onSendRich={(rich) => {
          if (chatMode === 'global') handleSendGlobal(rich);
          else handleSendDm(rich);
        }}
      />

      <ChatOptionsModal
        match={showChatOptions ? activeMatch : null}
        onClose={() => setShowChatOptions(false)}
        onReport={() => {
          setShowChatOptions(false);
          setReportTarget({ userId: activeMatch.partner_id, label: activeMatch.display_name });
        }}
        onUnmatch={async () => {
          if (!confirm('Hủy tương hợp với người này? Lịch sử tin nhắn sẽ bị xóa.')) return;
          setShowChatOptions(false);
          await unmatchConversation(activeMatch.match_id);
        }}
        onBlock={async () => {
          if (!confirm('Chặn người dùng này? Hai bạn sẽ không thấy nhau nữa.')) return;
          setShowChatOptions(false);
          await blockUser(activeMatch.partner_id);
        }}
      />

      <IcebreakerModal
        open={showIcebreaker}
        partnerName={chatMode === 'global' ? 'cả sảnh' : activeMatch?.display_name}
        onClose={() => setShowIcebreaker(false)}
        onSendGame={(gameCode) => {
          if (chatMode === 'global') handleSendGlobal(gameCode);
          else handleSendDm(gameCode);
        }}
      />
    </section>
  );
}
